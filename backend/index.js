import express from "express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import cors from "cors";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(
  cors({
    origin: "https://attendance-management-system-frontend-etbg.onrender.com",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(express.json());

// Test Route
app.get("/vimal", (req, res) => {
  res.send("Server says Hello Vimal");
});


// ======================
// Student Schema
// ======================

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    rollno: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);


// ======================
// Attendance Schema
// ======================

const attendanceSchema = new mongoose.Schema(
  {
    rollno: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["present", "absent"],
      required: true,
    },
  },
  { timestamps: true }
);

// One attendance per student per day
attendanceSchema.index({ rollno: 1, date: 1 }, { unique: true });

const Attendance = mongoose.model("Attendance", attendanceSchema);


// ======================
// Leave Reason Schema
// ======================

const leaveReasonSchema = new mongoose.Schema(
  {
    rollno: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const LeaveReason = mongoose.model("LeaveReason", leaveReasonSchema);


// ======================
// Add Student
// ======================

app.post("/students", async (req, res) => {
  try {
    const { name, rollno } = req.body;

    if (!name || !rollno) {
      return res.status(400).json({
        message: "Name and Roll Number are required",
      });
    }

    const student = new Student({ name, rollno });
    const savedStudent = await student.save();

    res.status(201).json({
      message: "Student added successfully",
      student: savedStudent,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Roll number already exists",
      });
    }
    res.status(500).json({
      message: "Failed to add student",
      error: error.message,
    });
  }
});


// ======================
// Get All Students
// ======================

app.get("/students", async (req, res) => {
  try {
    const students = await Student.find().sort({ rollno: 1 });
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch students",
      error: error.message,
    });
  }
});


// ======================
// Delete Student
// ======================

app.delete("/students/:id", async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Also delete attendance and leave reason records
    await Attendance.deleteMany({ rollno: student.rollno });
    await LeaveReason.deleteMany({ rollno: student.rollno });

    res.status(200).json({ message: "Student deleted successfully" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete student",
      error: error.message,
    });
  }
});


// ======================
// Mark Attendance (New)
// ======================

app.post("/attendance", async (req, res) => {
  try {
    const { rollno, date, status } = req.body;

    if (!rollno || !date || !status) {
      return res.status(400).json({
        message: "Roll number, date and status are required",
      });
    }

    if (!["present", "absent"].includes(status)) {
      return res.status(400).json({
        message: "Status must be present or absent",
      });
    }

    const studentExists = await Student.findOne({ rollno });
    if (!studentExists) {
      return res.status(404).json({
        message: "Student with this roll number not found",
      });
    }

    const attendance = new Attendance({
      rollno,
      date: new Date(date),
      status,
    });

    const savedAttendance = await attendance.save();

    res.status(201).json({
      message: "Attendance marked successfully",
      attendance: savedAttendance,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "Attendance already marked for today",
      });
    }
    res.status(500).json({
      message: "Failed to save attendance",
      error: error.message,
    });
  }
});


// ======================
// Update Attendance (Edit)
// ======================

app.put("/attendance", async (req, res) => {
  try {
    const { rollno, date, status } = req.body;

    if (!rollno || !date || !status) {
      return res.status(400).json({
        message: "Roll number, date and status are required",
      });
    }

    if (!["present", "absent"].includes(status)) {
      return res.status(400).json({
        message: "Status must be present or absent",
      });
    }

    const targetDate = new Date(date);
    const dayStart   = new Date(targetDate); dayStart.setHours(0, 0, 0, 0);
    const dayEnd     = new Date(targetDate); dayEnd.setHours(23, 59, 59, 999);

    const updated = await Attendance.findOneAndUpdate(
      { rollno, date: { $gte: dayStart, $lte: dayEnd } },
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        message: "Attendance record not found for this student and date",
      });
    }

    res.status(200).json({
      message: "Attendance updated successfully",
      attendance: updated,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update attendance",
      error: error.message,
    });
  }
});


// ======================
// Get Attendance
// ======================

app.get("/attendance", async (req, res) => {
  try {
    const attendance = await Attendance.find().sort({ date: -1 });
    res.status(200).json(attendance);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch attendance",
      error: error.message,
    });
  }
});


// ======================
// Submit Leave Reason
// ======================

app.post("/leave-reasons", async (req, res) => {
  try {
    const { rollno, date, reason } = req.body;

    if (!rollno || !date || !reason) {
      return res.status(400).json({
        message: "Roll number, date and reason are required",
      });
    }

    const studentExists = await Student.findOne({ rollno });
    if (!studentExists) {
      return res.status(404).json({
        message: "Student with this roll number not found",
      });
    }

    const targetDate = new Date(date);
    const dayStart   = new Date(targetDate); dayStart.setHours(0, 0, 0, 0);
    const dayEnd     = new Date(targetDate); dayEnd.setHours(23, 59, 59, 999);

    // Upsert — update if already submitted for this day, else create new
    const existing = await LeaveReason.findOne({
      rollno,
      date: { $gte: dayStart, $lte: dayEnd },
    });

    if (existing) {
      existing.reason = reason;
      await existing.save();
      return res.status(200).json({
        message: "Leave reason updated successfully",
        leaveReason: existing,
      });
    }

    const newReason = new LeaveReason({
      rollno,
      date: targetDate,
      reason,
    });

    const saved = await newReason.save();

    res.status(201).json({
      message: "Leave reason submitted successfully",
      leaveReason: saved,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to save leave reason",
      error: error.message,
    });
  }
});


// ======================
// Get All Leave Reasons
// ======================

app.get("/leave-reasons", async (req, res) => {
  try {
    const reasons = await LeaveReason.find().sort({ date: -1 });
    res.status(200).json(reasons);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch leave reasons",
      error: error.message,
    });
  }
});


// ======================
// MongoDB Connection
// ======================

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.log("MONGO_URI is missing in .env file");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB Atlas");
    app.listen(PORT, () => {
      console.log(`Server is running on PORT ${PORT}`);
    });
  })
  .catch((err) => {
    console.log("Database Connection Error:", err.message);
  });
