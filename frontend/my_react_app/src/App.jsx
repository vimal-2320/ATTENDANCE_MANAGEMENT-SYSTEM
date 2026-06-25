import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import "./App.css";
import Login from "./Login";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [students, setStudents]                 = useState([]);
  const [name, setName]                         = useState("");
  const [rollno, setRollno]                     = useState("");
  const [role, setRole]                         = useState(null);
  const [currentDateTime, setDateTime]          = useState(new Date());
  const [leaveReasons, setLeaveReasons]         = useState({});
  const [submittedReasons, setSubmittedReasons] = useState({});
  const [editingRows, setEditingRows]           = useState({});

  const isAdmin = role === "admin";

  /* ── Live clock ── */
  useEffect(() => {
    const t = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { fetchData(); }, []);

  /* ── Date helpers ── */
  const fmtDate = (d) =>
    d.toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const fmtTime = (d) =>
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });

  const todayStr = () => new Date().toISOString().split("T")[0];

  /* ── Fetch all data ── */
  const fetchData = async () => {
    try {
      const [sRes, aRes, lRes] = await Promise.all([
        //fetch("http://localhost:3000/students"),
        fetch(`${API}/students`),
        //fetch("http://localhost:3000/attendance"),
        fetch(`${API}/attendance`),
        //fetch("http://localhost:3000/leave-reasons"),
        fetch(`${API}/leave-reasons`)
      ]);

      if (!sRes.ok || !aRes.ok) throw new Error("Failed to fetch data");

      const sData = await sRes.json();
      const aData = await aRes.json();
      const lData = lRes.ok ? await lRes.json() : [];
      const today = todayStr();

      /* Build { rollno → reason } map for today */
      const reasonsMap = {};
      lData.forEach((r) => {
        const rDate = r.date
          ? new Date(r.date).toISOString().split("T")[0]
          : null;
        if (rDate === today) reasonsMap[r.rollno] = r.reason;
      });
      setSubmittedReasons(reasonsMap);

      /* Merge attendance into students */
      setStudents(
        sData.map((s) => {
          const rec = aData.find(
            (a) =>
              a.rollno === s.rollno &&
              new Date(a.date).toISOString().split("T")[0] === today
          );
          return { ...s, attendance: rec ? rec.status : "Not Marked" };
        })
      );
    } catch (e) {
      console.error("fetchData error:", e);
    }
  };

  /* ── Add Student ── */
  const addStudent = async () => {
    if (!name || !rollno) { alert("Please enter Name and Roll Number"); return; }
    try {
      const res  = await fetch(`${API}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, rollno }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message); return; }
      alert("Student Added Successfully");
      setName(""); setRollno(""); fetchData();
    } catch (e) { console.error(e); }
  };

  /* ── Delete Student ── */
  const deleteStudent = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      const res  = await fetch(`${API}/students/${id}`, {
        method: "DELETE" });
      const data = await res.json();
      alert(data.message); fetchData();
    } catch (e) { console.error(e); }
  };

  /* ── Mark / Re-mark Attendance ── */
  const markAttendance = async (rollno, status) => {
    try {
      const today   = todayStr();
      const student = students.find((s) => s.rollno === rollno);
      const isUpdate = student?.attendance !== "Not Marked";

      const res = await fetch(`${API}/attendance`, {
        method: isUpdate ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollno, date: today, status }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message); return; }

      setEditingRows((prev) => { const n = { ...prev }; delete n[rollno]; return n; });
      alert(data.message);
      fetchData();
    } catch (e) { console.error(e); }
  };

  /* ── Toggle edit mode (Admin) ── */
  const toggleEditRow = (rollno) => {
    setEditingRows((prev) =>
      prev[rollno]
        ? (() => { const n = { ...prev }; delete n[rollno]; return n; })()
        : { ...prev, [rollno]: true }
    );
  };

  /* ── Submit Leave Reason (Student → DB) ── */
  const submitLeaveReason = async (studentRollno) => {
    const reason = leaveReasons[studentRollno]?.trim();
    if (!reason) { alert("Please enter a leave reason before submitting."); return; }
    try {
      const today = todayStr();
      const res   = await fetch(`${API}/leave-reasons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rollno: studentRollno, date: today, reason }),
      });

      // Handle both JSON and non-JSON responses gracefully
      let data = {};
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        data = await res.json();
      }

      if (!res.ok) {
        alert(data.message || `Server error: ${res.status}`);
        return;
      }

      alert("Leave reason submitted successfully!");
      setLeaveReasons((prev) => { const n = { ...prev }; delete n[studentRollno]; return n; });
      fetchData();
    } catch (e) {
      console.error("submitLeaveReason error:", e);
      alert("Network error — could not submit leave reason. Check the server is running.");
    }
  };

  /* ── Export to Excel (Admin only) ── */
  const exportToExcel = () => {
    const today = new Date().toLocaleDateString("en-IN", {
      day: "2-digit", month: "2-digit", year: "numeric",
    });

    const rows = students.map((s, i) => ({
      "S.No":              i + 1,
      "Name":              s.name,
      "Roll No":           s.rollno,
      "Attendance Status": s.attendance === "present"
                             ? "Present"
                             : s.attendance === "absent"
                             ? "Absent"
                             : "Not Marked",
      "Leave Reason":      submittedReasons[s.rollno] || "—",
      "Date":              today,
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);

    /* Column widths */
    worksheet["!cols"] = [
      { wch: 6 },   // S.No
      { wch: 22 },  // Name
      { wch: 14 },  // Roll No
      { wch: 18 },  // Status
      { wch: 30 },  // Leave Reason
      { wch: 14 },  // Date
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");

    const fileName = `Attendance_${today.replace(/\//g, "-")}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  /* ── Stats ── */
  const total        = students.length;
  const presentCount = students.filter((s) => s.attendance === "present").length;
  const absentCount  = students.filter((s) => s.attendance === "absent").length;
  const notMarked    = students.filter((s) => s.attendance === "Not Marked").length;
  const rate         = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  if (!role) return <Login onLogin={setRole} />;

  return (
    <div className="app-wrapper">

      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-left">
          <div className="header-badge">AMS</div>
          <div>
            <h1 className="header-title">Attendance Management System</h1>
            <p className="header-sub">
              {isAdmin ? "Administrator Panel" : "Student View"}
              &nbsp;·&nbsp;
              <span className="role-chip">{role.toUpperCase()}</span>
            </p>
          </div>
        </div>
        <div className="header-right">
          <div className="date-time-block">
            <span className="date-str">📅 {fmtDate(currentDateTime)}</span>
            <span className="time-str">🕐 {fmtTime(currentDateTime)}</span>
          </div>
          <button className="logout-btn" onClick={() => setRole(null)}>Logout</button>
        </div>
      </header>

      {/* ── Student-only centred page heading ── */}
      {!isAdmin && (
        <div className="student-page-heading">
          <h2 className="student-heading-title">📚 Attendance Management System</h2>
          <p className="student-heading-sub">View your attendance status for today</p>
        </div>
      )}

      {/* ── Main ── */}
      <main className="app-main">

        {/* Add Student — Admin only */}
        {isAdmin && (
          <section className="form-section">
            <span className="section-label">➕ Add New Student</span>
            <div className="form-row">
              <input className="form-input" type="text" placeholder="Full Name"
                value={name} onChange={(e) => setName(e.target.value)} />
              <input className="form-input" type="text" placeholder="Roll Number"
                value={rollno} onChange={(e) => setRollno(e.target.value)} />
              <button className="add-btn" onClick={addStudent}>Add Student</button>
            </div>
          </section>
        )}

        {/* ── Stats ── */}
        <div className={`stats-grid ${!isAdmin ? "stats-grid-student" : ""}`}>
          <div className="stat-card stat-total">
            <div className="stat-row">
              <div className="stat-icon-wrap">👥</div>
              <div className="stat-info">
                <span className="stat-label">Total Students</span>
                <span className="stat-value">{total}</span>
              </div>
            </div>
          </div>
          <div className="stat-card stat-present">
            <div className="stat-row">
              <div className="stat-icon-wrap">✅</div>
              <div className="stat-info">
                <span className="stat-label">Present Today</span>
                <span className="stat-value">{presentCount}</span>
              </div>
            </div>
          </div>
          <div className="stat-card stat-absent">
            <div className="stat-row">
              <div className="stat-icon-wrap">❌</div>
              <div className="stat-info">
                <span className="stat-label">Absent Today</span>
                <span className="stat-value">{absentCount}</span>
              </div>
            </div>
          </div>
          {isAdmin && (
            <div className="stat-card stat-rate">
              <div className="stat-row">
                <div className="stat-icon-wrap">📊</div>
                <div className="stat-info">
                  <span className="stat-label">Attendance Rate</span>
                  <span className="stat-value">{rate}%</span>
                </div>
              </div>
              <div className="rate-bar-track">
                <div className="rate-bar-fill" style={{ width: `${rate}%` }}></div>
              </div>
            </div>
          )}
        </div>

        {/* ── Table ── */}
        <section className="table-section table-section-centered">
          <div className="table-header-row">
            <span className="section-label">📋 Student Attendance Register</span>
            <div className="table-header-actions">
              {isAdmin
                ? <span className="table-count">{notMarked} pending · {total} total</span>
                : <span className="table-count">Today · {total} students</span>
              }
              {/* Export button — Admin only */}
              {isAdmin && (
                <button className="export-btn" onClick={exportToExcel}>
                  ⬇ Export Excel
                </button>
              )}
            </div>
          </div>

          <div className="table-wrapper table-centered">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Name</th>
                  <th>Roll No</th>
                  {isAdmin && <th>Mark Present</th>}
                  {isAdmin && <th>Mark Absent</th>}
                  <th>Attendance Status</th>
                  <th>Leave Reason</th>
                  {isAdmin && <th>Edit</th>}
                  {isAdmin && <th>Delete</th>}
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan={isAdmin ? 9 : 5}>
                      No students found. Add students to get started.
                    </td>
                  </tr>
                ) : (
                  students.map((student, i) => {
                    const att        = student.attendance;
                    const submitted  = submittedReasons[student.rollno];
                    const isEditing  = !!editingRows[student.rollno];
                    const canMark    = att === "Not Marked" || isEditing;

                    /* Status badge */
                    const statusBadge = (
                      <span className={`status-badge ${
                        att === "present" ? "badge-present"
                        : att === "absent" ? "badge-absent"
                        : "badge-pending"
                      }`}>
                        {att === "present" ? "✓ Present"
                         : att === "absent"  ? "✗ Absent"
                         : "⏳ Pending"}
                      </span>
                    );

                    /* Leave reason cell */
                    let leaveReasonCell;
                    if (isAdmin) {
                      leaveReasonCell = submitted
                        ? <span className="reason-text">👉 {submitted}</span>
                        : <span className="reason-none">—</span>;
                    } else {
                      if (att === "present") {
                        leaveReasonCell = <span className="reason-none">—</span>;
                      } else if (submitted) {
                        leaveReasonCell = <span className="reason-submitted">✅ {submitted}</span>;
                      } else {
                        leaveReasonCell = (
                          <div className="leave-input-group">
                            <input
                              className="leave-input"
                              type="text"
                              placeholder="Enter reason…"
                              value={leaveReasons[student.rollno] || ""}
                              onChange={(e) =>
                                setLeaveReasons((prev) => ({
                                  ...prev,
                                  [student.rollno]: e.target.value,
                                }))
                              }
                            />
                            <button
                              className="leave-submit-btn"
                              onClick={() => submitLeaveReason(student.rollno)}
                            >
                              Submit
                            </button>
                          </div>
                        );
                      }
                    }

                    return (
                      <tr key={student._id} className={isEditing ? "row-editing" : ""}>
                        <td className="td-sno">{i + 1}</td>
                        <td className="td-name">{student.name}</td>
                        <td className="td-roll">{student.rollno}</td>

                        {isAdmin && (
                          <td>
                            <button
                              className="mark-btn mark-present"
                              onClick={() => markAttendance(student.rollno, "present")}
                              disabled={!canMark}
                            >✓ Present</button>
                          </td>
                        )}
                        {isAdmin && (
                          <td>
                            <button
                              className="mark-btn mark-absent"
                              onClick={() => markAttendance(student.rollno, "absent")}
                              disabled={!canMark}
                            >✗ Absent</button>
                          </td>
                        )}

                        <td>{statusBadge}</td>
                        <td>{leaveReasonCell}</td>

                        {isAdmin && (
                          <td>
                            {att !== "Not Marked" ? (
                              <button
                                className={`edit-btn ${isEditing ? "edit-btn-cancel" : ""}`}
                                onClick={() => toggleEditRow(student.rollno)}
                              >
                                {isEditing ? "✕ Cancel" : "✏ Edit"}
                              </button>
                            ) : (
                              <span className="reason-none">—</span>
                            )}
                          </td>
                        )}

                        {isAdmin && (
                          <td>
                            <button className="delete-btn" onClick={() => deleteStudent(student._id)}>
                              🗑 Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

      </main>
      {/* ── Footer ── */}
      <footer className="app-footer">
  <div className="footer-left">
    <div className="footer-title">
     ©Attendance Management System
    </div>

    <div className="footer-date">
      {new Date().toLocaleDateString()} |{" "}
      {new Date().toLocaleTimeString()}
    </div>
  </div>

  <div className="footer-right">
    <div className="footer-made">
      Made with ❤️ by Vimal P K
    </div>

    <div className="footer-email">
      vimalprabhupk@gmail.com
    </div>
  </div>
</footer>

    </div>
  );
}

export default App;
