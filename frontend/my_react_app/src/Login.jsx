import React, { useState } from "react";
import "./Login.css";

const USERS = [
  // Admin
  { username: "admin",  password: "admin123",         role: "admin"   },


    { username: "24EIR088", password: "sanmathi123", role: "student" },
    { username: "24EIR089", password: "santhosh123", role: "student" },
    { username: "24EIR090", password: "saran123", role: "student" },
    { username: "24EIR092", password: "sharmitha123", role: "student" },
    { username: "24EIR093", password: "shrihari123", role: "student" },
    { username: "24EIR094", password: "sibiraj123", role: "student" },
    { username: "24EIR095", password: "singaaravelan123", role: "student" },
    { username: "24EIR096", password: "sivapriya123", role: "student" },
    { username: "24EIR097", password: "sridharan123", role: "student" },
    { username: "24EIR098", password: "subikshaa123", role: "student" },
    { username: "24EIR099", password: "suganth123", role: "student" },
    { username: "24EIR100", password: "suman123", role: "student" },
    { username: "24EIR101", password: "sundari123", role: "student" },
    { username: "24EIR102", password: "suneetha123", role: "student" },
    { username: "24EIR103", password: "tamilarasu123", role: "student" },
    { username: "24EIR104", password: "thanmathi123", role: "student" },
    { username: "24EIR105", password: "tharaneesh123", role: "student" },
    { username: "24EIR107", password: "thirumurugan123", role: "student" },
    { username: "24EIR108", password: "titiksha123", role: "student" },
    { username: "24EIR110", password: "uthaya123", role: "student" },
    { username: "24EIR111", password: "vaishnaa123", role: "student" },
    { username: "24EIR112", password: "varshini123", role: "student" },
    { username: "24EIR114", password: "vidhya123", role: "student" },
    { username: "24EIR115", password: "vigneshwar123", role: "student" },
    { username: "24EIR117", password: "vimalpk123", role: "student" },
    { username: "24EIR118", password: "vishal123", role: "student" },
    { username: "24EIR119", password: "viswajit123", role: "student" },
    { username: "24EIR120", password: "yogeshwaran123", role: "student" },
  
    { username: "24EIL125", password: "kathir123", role: "student" },
    { username: "24EIL126", password: "rahul123", role: "student" },
    { username: "24EIL127", password: "rishvanth123", role: "student" },
    { username: "24EIL128", password: "sugaash123", role: "student" },
  
    { username: "23EIR038", password: "harina123", role: "student" },
  
    { username: "24EEL126", password: "dharaneesh123", role: "student" },
    { username: "24EEL128", password: "jayamurugan123", role: "student" },
    { username: "24EEL130", password: "mithileshwaran123", role: "student" },
    { username: "24EEL131", password: "prethivn123", role: "student" },
    { username: "24EEL133", password: "shreelakshman123", role: "student" },
    { username: "24EEL135", password: "vimal123", role: "student" },
  
    { username: "24EER002", password: "abishek123", role: "student" },
    { username: "24EER003", password: "ahish123", role: "student" },
    { username: "24EER004", password: "ajmal123", role: "student" },
    { username: "24EER005", password: "akil123", role: "student" },
    { username: "24EER006", password: "allan123", role: "student" },
    { username: "24EER008", password: "anburose123", role: "student" },
    { username: "24EER009", password: "aravinth123", role: "student" },
    { username: "24EER010", password: "arul123", role: "student" },
    { username: "24EER011", password: "arul123", role: "student" },
    { username: "24EER013", password: "ayishwarya123", role: "student" },
    { username: "24EER014", password: "balamurugan123", role: "student" },
    { username: "24EER017", password: "bharanidharan123", role: "student" },
    { username: "24EER019", password: "chiranjeevi123", role: "student" },
    { username: "24EER021", password: "darshan123", role: "student" },
    { username: "24EER022", password: "deebesh123", role: "student" },
    { username: "24EER024", password: "dhakkshin123", role: "student" },
    { username: "24EER025", password: "dhanam123", role: "student" },
    { username: "24EER026", password: "dhanush123", role: "student" },
    { username: "24EER027", password: "dharshan123", role: "student" },
    { username: "24EER028", password: "dharshine123", role: "student" },
    { username: "24EER029", password: "dharshini123", role: "student" }

];

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleLogin = () => {
    if (!username || !password) { alert("Please enter your credentials"); return; }
    setLoading(true);
    setTimeout(() => {
      const match = USERS.find(
        (u) => u.username === username && u.password === password
      );
      if (match) {
        onLogin(match.role);
      } else {
        alert("Invalid Credentials");
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="login-wrapper">
      <div className="login-container">

        <div className="login-accent">
          <div className="accent-icon">🎓</div>
          <h2 className="accent-title">Attendance portal</h2>
          <p className="accent-subtitle">Track · Monitor · Succeed</p>
          <div className="dots">
            <span></span><span></span><span></span>
          </div>
        </div>

        <div className="login-card">

          <div className="login-heading">
            <div className="heading-badge">AMS</div>
            <h1 className="system-title">ATTENDANCE<br/>MANAGEMENT SYSTEM</h1>
          </div>

          <div className="login-divider"></div>

          <p className="login-sub">LOGIN TO AMS🏫</p>

          <div className="input-group">
            <label>Username</label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input type="text" placeholder="Enter username"
                value={username} onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
            </div>
          </div>

          <div className="input-group">
            <label>Password</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input type="password" placeholder="Enter password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
            </div>
          </div>

          <button className={`login-btn ${loading ? "loading" : ""}`}
            onClick={handleLogin} disabled={loading}>
            {loading ? <span className="spinner"></span> : "Sign In →"}
          </button>

        </div>
      </div>
    </div>
  );
}

export default Login;
