
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const db = new Database("exam_guardrail.db");
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT,
    name TEXT,
    usn TEXT,
    branch TEXT,
    year TEXT,
    semester TEXT,
    profile_picture TEXT
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    description TEXT,
    duration INTEGER,
    start_time INTEGER,
    branch TEXT,
    year TEXT,
    semester TEXT,
    lecturer_id INTEGER,
    strictness TEXT,
    FOREIGN KEY(lecturer_id) REFERENCES users(id)
  );

  -- Migration: Add semester column if it doesn't exist
  PRAGMA table_info(exams);
`);

try {
  db.exec("ALTER TABLE exams ADD COLUMN semester TEXT");
} catch (e) {}

try {
  db.exec("ALTER TABLE users ADD COLUMN semester TEXT");
} catch (e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER,
    text TEXT,
    options TEXT,
    correct_option INTEGER,
    FOREIGN KEY(exam_id) REFERENCES exams(id)
  );

  CREATE TABLE IF NOT EXISTS exam_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER,
    student_id INTEGER,
    start_time INTEGER,
    end_time INTEGER,
    score INTEGER,
    credibility_score INTEGER,
    status TEXT,
    summary TEXT,
    FOREIGN KEY(exam_id) REFERENCES exams(id),
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS violation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attempt_id INTEGER,
    type TEXT,
    details TEXT,
    timestamp INTEGER,
    risk_score INTEGER,
    FOREIGN KEY(attempt_id) REFERENCES exam_attempts(id)
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  const PORT = 3000;

  // Middleware for Auth
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch (e) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // Auth Routes
  app.post("/api/auth/register", async (req, res) => {
    const { username, password, role, name, usn, branch, year, semester } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      const result = db.prepare("INSERT INTO users (username, password, role, name, usn, branch, year, semester) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
        username, hashedPassword, role, name, usn, branch, year, semester
      );
      res.json({ id: result.lastInsertRowid });
    } catch (e) {
      res.status(400).json({ error: "Username already exists" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, role: user.role, username: user.username }, JWT_SECRET);
    res.json({ token, user: { id: user.id, role: user.role, name: user.name, usn: user.usn, branch: user.branch, year: user.year, semester: user.semester } });
  });

  // Exam Routes
  app.get("/api/exams", authenticate, (req: any, res) => {
    if (req.user.role === "lecturer") {
      const exams = db.prepare("SELECT * FROM exams WHERE lecturer_id = ?").all(req.user.id);
      res.json(exams);
    } else {
      const user: any = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
      const exams = db.prepare("SELECT * FROM exams WHERE branch = ? AND year = ? AND semester = ?").all(user.branch, user.year, user.semester);
      res.json(exams);
    }
  });

  app.get("/api/exams/:id", authenticate, (req, res) => {
    const exam: any = db.prepare("SELECT * FROM exams WHERE id = ?").get(req.params.id);
    if (!exam) return res.status(404).json({ error: "Exam not found" });
    
    const questions = db.prepare("SELECT * FROM questions WHERE exam_id = ?").all(exam.id);
    exam.questions = questions.map((q: any) => ({
      ...q,
      options: JSON.parse(q.options)
    }));
    
    res.json(exam);
  });

  app.post("/api/exams", authenticate, (req: any, res) => {
    if (req.user.role !== "lecturer") return res.status(403).json({ error: "Forbidden" });
    const { title, description, duration, start_time, branch, year, semester, strictness, questions } = req.body;
    
    try {
      const result = db.prepare("INSERT INTO exams (title, description, duration, start_time, branch, year, semester, lecturer_id, strictness) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
        title, description, duration, start_time, branch, year, semester, req.user.id, strictness
      );
      const examId = result.lastInsertRowid;
      const insertQuestion = db.prepare("INSERT INTO questions (exam_id, text, options, correct_option) VALUES (?, ?, ?, ?)");
      for (const q of questions) {
        insertQuestion.run(examId, q.text, JSON.stringify(q.options), q.correct_option);
      }
      res.json({ id: examId });
    } catch (err) {
      console.error("Failed to create exam:", err);
      res.status(500).json({ error: "Failed to create exam" });
    }
  });

  app.get("/api/exams/:id", authenticate, (req: any, res) => {
    const exam: any = db.prepare("SELECT * FROM exams WHERE id = ?").get(req.params.id);
    const questions = db.prepare("SELECT * FROM questions WHERE exam_id = ?").all(req.params.id);
    res.json({ ...exam, questions: questions.map((q: any) => ({ ...q, options: JSON.parse(q.options) })) });
  });

  app.post("/api/exams/:id/submit", authenticate, (req: any, res) => {
    const { score, credibility_score, violations, summary } = req.body;
    const result = db.prepare("INSERT INTO exam_attempts (exam_id, student_id, start_time, end_time, score, credibility_score, status, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      req.params.id, req.user.id, Date.now() - 3600000, Date.now(), score, credibility_score, "completed", summary
    );
    const attemptId = result.lastInsertRowid;
    const insertViolation = db.prepare("INSERT INTO violation_logs (attempt_id, type, details, timestamp, risk_score) VALUES (?, ?, ?, ?, ?)");
    for (const v of violations) {
      insertViolation.run(attemptId, v.type, v.details, v.timestamp, v.riskScore);
    }
    res.json({ id: attemptId });
  });

  app.get("/api/reports", authenticate, (req: any, res) => {
    if (req.user.role !== "lecturer") return res.status(403).json({ error: "Forbidden" });
    const reports = db.prepare(`
      SELECT 
        ea.id, 
        ea.score, 
        ea.credibility_score as focusScore, 
        ea.end_time as generatedAt, 
        ea.status, 
        u.name as studentName, 
        e.title as examTitle,
        (SELECT COUNT(*) FROM violation_logs WHERE attempt_id = ea.id) as totalViolations
      FROM exam_attempts ea
      JOIN users u ON ea.student_id = u.id
      JOIN exams e ON ea.exam_id = e.id
      WHERE e.lecturer_id = ?
      ORDER BY ea.end_time DESC
    `).all(req.user.id);
    res.json(reports);
  });

  app.delete("/api/reports/:id", authenticate, (req: any, res) => {
    if (req.user.role !== "lecturer") return res.status(403).json({ error: "Forbidden" });
    db.prepare("DELETE FROM violation_logs WHERE attempt_id = ?").run(req.params.id);
    db.prepare("DELETE FROM exam_attempts WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/user/profile", authenticate, (req: any, res) => {
    const user = db.prepare("SELECT id, username, role, name, usn, branch, year, semester, profile_picture FROM users WHERE id = ?").get(req.user.id);
    res.json(user);
  });

  app.post("/api/user/profile", authenticate, (req: any, res) => {
    const { name, profile_picture, branch, year, semester } = req.body;
    db.prepare("UPDATE users SET name = ?, profile_picture = ?, branch = ?, year = ?, semester = ? WHERE id = ?").run(
      name, profile_picture, branch, year, semester, req.user.id
    );
    res.json({ success: true });
  });

  app.put("/api/exams/:id", authenticate, (req: any, res) => {
    if (req.user.role !== "lecturer") return res.status(403).json({ error: "Forbidden" });
    const { title, description, duration, start_time, branch, year, semester, strictness, questions } = req.body;
    
    try {
      db.prepare("UPDATE exams SET title = ?, description = ?, duration = ?, start_time = ?, branch = ?, year = ?, semester = ?, strictness = ? WHERE id = ? AND lecturer_id = ?").run(
        title, description, duration, start_time, branch, year, semester, strictness, req.params.id, req.user.id
      );
      
      db.prepare("DELETE FROM questions WHERE exam_id = ?").run(req.params.id);
      const insertQuestion = db.prepare("INSERT INTO questions (exam_id, text, options, correct_option) VALUES (?, ?, ?, ?)");
      for (const q of questions) {
        insertQuestion.run(req.params.id, q.text, JSON.stringify(q.options), q.correct_option);
      }
      res.json({ success: true });
    } catch (err) {
      console.error("Failed to update exam:", err);
      res.status(500).json({ error: "Failed to update exam" });
    }
  });

  app.delete("/api/exams/:id", authenticate, (req: any, res) => {
    if (req.user.role !== "lecturer") return res.status(403).json({ error: "Forbidden" });
    db.prepare("DELETE FROM questions WHERE exam_id = ?").run(req.params.id);
    db.prepare("DELETE FROM exams WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/student/history", authenticate, (req: any, res) => {
    const history = db.prepare(`
      SELECT ea.*, e.title as exam_title 
      FROM exam_attempts ea 
      JOIN exams e ON ea.exam_id = e.id 
      WHERE ea.student_id = ?
    `).all(req.user.id);
    res.json(history);
  });

  // Real-time Monitoring with Socket.IO
  const activeSessions: Record<string, any> = {};

  io.on("connection", (socket) => {
    socket.on("join-exam", (data) => {
      activeSessions[socket.id] = {
        socketId: socket.id,
        studentId: data.studentId,
        studentName: data.studentName,
        examId: data.examId,
        lecturerId: data.lecturerId,
        score: 100,
        violations: [],
        lastActive: Date.now(),
        isOnline: true
      };
      socket.join(`exam-${data.examId}`);
      if (data.lecturerId) {
        socket.join(`lecturer-${data.lecturerId}`);
        io.to(`lecturer-${data.lecturerId}`).emit("monitor-update", Object.values(activeSessions).filter(s => s.lecturerId === data.lecturerId));
      }
    });

    socket.on("violation", (data) => {
      const session = activeSessions[socket.id];
      if (session) {
        session.violations.push(data);
        const riskTotal = session.violations.reduce((acc: number, v: any) => acc + (v.riskScore || 0), 0);
        session.score = Math.max(0, 100 - riskTotal);
        session.lastActive = Date.now();
        if (session.lecturerId) {
          io.to(`lecturer-${session.lecturerId}`).emit("monitor-update", Object.values(activeSessions).filter(s => s.lecturerId === session.lecturerId));
        }
      }
    });

    socket.on("exam-completed", (data) => {
      const session = activeSessions[socket.id];
      if (session) {
        session.status = "completed";
        session.finalScore = data.score;
        session.finalCredibility = data.credibilityScore;
        if (session.lecturerId) {
          io.to(`lecturer-${session.lecturerId}`).emit("monitor-update", Object.values(activeSessions).filter(s => s.lecturerId === session.lecturerId));
        }
        delete activeSessions[socket.id];
      }
    });

    socket.on("lecturer-join", (lecturerId) => {
      socket.join(`lecturer-${lecturerId}`);
      // Send initial state
      socket.emit("monitor-update", Object.values(activeSessions).filter(s => s.lecturerId === lecturerId));
    });

    socket.on("disconnect", () => {
      const session = activeSessions[socket.id];
      if (session) {
        session.isOnline = false;
        if (session.lecturerId) {
          io.to(`lecturer-${session.lecturerId}`).emit("monitor-update", Object.values(activeSessions).filter(s => s.lecturerId === session.lecturerId));
        }
        // Keep session for a bit or delete
        delete activeSessions[socket.id];
      }
    });
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => res.sendFile(path.join(process.cwd(), "dist", "index.html")));
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
