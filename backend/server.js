const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),

  ssl: {
    minVersion: "TLSv1.2",
  },

  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
  connectTimeout: 20000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

db.on("connection", (connection) => {
  connection.on("error", (err) => {
    console.error("Database connection error:", err.message);
  });
});

// Check database connection
db.getConnection((err, connection) => {
  if (err) {
    console.error("MySQL connection failed:", err.message);
    return;
  }

  console.log("MySQL connected successfully!");
  connection.release();
});

/*
==================================================
TIME HELPER FUNCTIONS
==================================================
*/

// Convert an India date and time into a UTC timestamp.
// India uses UTC+05:30 and does not observe daylight saving time.
function indiaDateTimeToTimestamp(dateValue, timeValue) {
  const date = String(dateValue).slice(0, 10);
  let time = String(timeValue).slice(0, 8);

  if (time.length === 5) {
    time += ":00";
  }

  return new Date(`${date}T${time}+05:30`).getTime();
}

// Get the current date and time in India.
function getIndiaDateTime() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const getPart = (type) =>
    parts.find((part) => part.type === type).value;

  return {
    date: `${getPart("year")}-${getPart("month")}-${getPart("day")}`,
    time: `${getPart("hour")}:${getPart("minute")}:${getPart("second")}`,
  };
}

/*
==================================================
JWT AUTHENTICATION MIDDLEWARE
==================================================
*/

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token is required",
    });
  }

  const token = authHeader.split(" ")[1];

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Authentication configuration error",
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        message: "Invalid or expired token",
      });
    }

    req.user = decoded;
    next();
  });
}

/*
==================================================
ROLE AUTHORIZATION MIDDLEWARE
==================================================
*/

function authorizeRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You are not authorized to access this resource",
      });
    }

    next();
  };
}

/*
==================================================
VERIFY USER ID FROM JWT
==================================================
*/

function authorizeOwnId(paramName) {
  return (req, res, next) => {
    if (
      !req.user ||
      Number(req.params[paramName]) !== Number(req.user.id)
    ) {
      return res.status(403).json({
        message: "You are not authorized to access this account",
      });
    }

    next();
  };
}

/*
==================================================
VERIFY TEACHER ID FROM JWT
==================================================
*/

function authorizeTeacherId(req, res, next) {
  if (
    !req.user ||
    req.user.role !== "teacher" ||
    Number(req.params.teacherId) !== Number(req.user.id)
  ) {
    return res.status(403).json({
      message: "You are not authorized to access this teacher account",
    });
  }

  next();
}

/*
==================================================
HOME
==================================================
*/

app.get("/", (req, res) => {
  res.send("SmartAttend Backend is running!");
});

/*
==================================================
REGISTER
==================================================
*/

app.post("/api/register", async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    section,
  } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({
      message: "All fields are required",
    });
  }

  if (role === "student" && !section) {
    return res.status(400).json({
      message: "Section is required for students",
    });
  }

  if (!["student", "teacher"].includes(role)) {
    return res.status(400).json({
      message: "Invalid account type",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const userSection =
      role === "student" ? section : null;

    const sql = `
      INSERT INTO users
      (
        name,
        email,
        password,
        role,
        section
      )
      VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [
        name,
        email,
        hashedPassword,
        role,
        userSection,
      ],
      (err, result) => {
        if (err) {
          console.error("Registration error:", err);

          if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
              message: "Email is already registered",
            });
          }

          return res.status(500).json({
            message: "Registration failed",
          });
        }

        res.status(201).json({
          message: "User registered successfully",
          userId: result.insertId,
        });
      }
    );
  } catch (err) {
    console.error("Password hashing error:", err);

    res.status(500).json({
      message: "Registration failed",
    });
  }
});

/*
==================================================
LOGIN
==================================================
*/

app.post("/api/login", async (req, res) => {
  const {
    email,
    password,
  } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  const sql = `
    SELECT
      id,
      name,
      email,
      password,
      role,
      section,
      roll_number,
      branch,
      semester
    FROM users
    WHERE email = ?
  `;

  db.query(sql, [email], async (err, results) => {
    if (err) {
      console.error("Login error:", err);

      return res.status(500).json({
        message: "Login failed",
      });
    }

    if (results.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const user = results[0];

    try {
      const isBcryptHash =
        /^\$2[aby]\$\d{2}\$/.test(user.password);

      let passwordMatches = false;

      if (isBcryptHash) {
        passwordMatches = await bcrypt.compare(
          password,
          user.password
        );
      } else {
        passwordMatches = password === user.password;

        if (passwordMatches) {
          const hashedPassword = await bcrypt.hash(
            password,
            10
          );

          await new Promise((resolve, reject) => {
            db.query(
              "UPDATE users SET password = ? WHERE id = ?",
              [hashedPassword, user.id],
              (updateErr) => {
                if (updateErr) {
                  return reject(updateErr);
                }

                resolve();
              }
            );
          });
        }
      }

      if (!passwordMatches) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      const {
        password: storedPassword,
        ...safeUser
      } = user;

      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
        },
        process.env.JWT_SECRET,
        {
          expiresIn: "1d",
        }
      );

      res.json({
        message: "Login successful",
        user: safeUser,
        token,
      });
    } catch (loginError) {
      console.error("Password verification error:", loginError);

      res.status(500).json({
        message: "Login failed",
      });
    }
  });
});

/*
==================================================
STUDENT PROFILE
==================================================
*/

/*
GET STUDENT PROFILE
*/

app.get(
  "/api/student/profile/:studentId",
  authenticateToken,
  authorizeRole("student"),
  authorizeOwnId("studentId"),
  (req, res) => {
    const studentId = req.user.id;

    const sql = `
      SELECT
        id,
        name,
        email,
        role,
        section,
        roll_number,
        branch,
        semester
      FROM users
      WHERE id = ?
        AND role = 'student'
    `;

    db.query(sql, [studentId], (err, results) => {
      if (err) {
        console.error("Student profile fetch error:", err);

        return res.status(500).json({
          message: "Failed to fetch student profile",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      res.json({
        profile: results[0],
      });
    });
  }
);

/*
UPDATE STUDENT PROFILE
*/

app.put(
  "/api/student/profile/:studentId",
  authenticateToken,
  authorizeRole("student"),
  authorizeOwnId("studentId"),
  (req, res) => {
    const studentId = req.user.id;

    const {
      roll_number,
      branch,
      semester,
    } = req.body;

    if (!roll_number || !branch || !semester) {
      return res.status(400).json({
        message: "Roll number, branch and semester are required",
      });
    }

    const sql = `
      UPDATE users
      SET
        roll_number = ?,
        branch = ?,
        semester = ?
      WHERE id = ?
        AND role = 'student'
    `;

    db.query(
      sql,
      [
        roll_number,
        branch,
        semester,
        studentId,
      ],
      (err, result) => {
        if (err) {
          console.error("Student profile update error:", err);

          return res.status(500).json({
            message: "Failed to update student profile",
          });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            message: "Student not found",
          });
        }

        res.json({
          message: "Student profile updated successfully",
          profile: {
            roll_number,
            branch,
            semester: Number(semester),
          },
        });
      }
    );
  }
);

/*
==================================================
UPDATE STUDENT SECTION
==================================================
*/

app.put(
  "/api/users/:id/section",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const { id } = req.params;
    const { section } = req.body;

    if (!section) {
      return res.status(400).json({
        message: "Section is required",
      });
    }

    const sql = `
      UPDATE users
      SET section = ?
      WHERE id = ?
        AND role = 'student'
    `;

    db.query(sql, [section, id], (err, result) => {
      if (err) {
        console.error("Section update error:", err);

        return res.status(500).json({
          message: "Failed to update section",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      res.json({
        message: "Student section updated successfully",
        id: Number(id),
        section,
      });
    });
  }
);

/*
==================================================
CREATE ATTENDANCE SESSION
==================================================
*/

app.post(
  "/api/sessions",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const {
      subject_id,
      section,
      class_date,
      start_time,
      end_time,
      qr_validity,
    } = req.body;

    const teacher_id = req.user.id;

    if (
      !subject_id ||
      !section ||
      !class_date ||
      !start_time ||
      !end_time ||
      !qr_validity
    ) {
      return res.status(400).json({
        message: "All session fields are required",
      });
    }

    const sql = `
      INSERT INTO attendance_sessions
      (
        teacher_id,
        subject_id,
        section,
        class_date,
        start_time,
        end_time,
        qr_validity
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      sql,
      [
        teacher_id,
        subject_id,
        section,
        class_date,
        start_time,
        end_time,
        qr_validity,
      ],
      (err, result) => {
        if (err) {
          console.error("Session creation error:", err);

          return res.status(500).json({
            message: "Failed to create attendance session",
          });
        }

        res.status(201).json({
          message: "Attendance session created successfully",
          sessionId: result.insertId,
        });
      }
    );
  }
);

/*
==================================================
GET ATTENDANCE SESSION BY ID
==================================================
*/

app.get(
  "/api/sessions/:id",
  authenticateToken,
  authorizeRole("student", "teacher"),
  (req, res) => {
    const sessionId = req.params.id;

    const sql = `
      SELECT
        attendance_sessions.id,
        attendance_sessions.teacher_id,
        attendance_sessions.subject_id,
        subjects.name AS subject_name,
        subjects.code AS subject_code,
        attendance_sessions.section,
        attendance_sessions.class_date,
        attendance_sessions.start_time,
        attendance_sessions.end_time,
        attendance_sessions.qr_validity,
        attendance_sessions.created_at

      FROM attendance_sessions

      INNER JOIN subjects
        ON attendance_sessions.subject_id = subjects.id

      WHERE attendance_sessions.id = ?

        AND (
          (
            ? = 'teacher'
            AND attendance_sessions.teacher_id = ?
          )

          OR

          (
            ? = 'student'
            AND EXISTS (
              SELECT 1
              FROM users
              WHERE users.id = ?
                AND users.role = 'student'
                AND users.section = attendance_sessions.section
            )
          )
        )
    `;

    db.query(
      sql,
      [
        sessionId,
        req.user.role,
        req.user.id,
        req.user.role,
        req.user.id,
      ],
      (err, results) => {
        if (err) {
          console.error("Session fetch error:", err);

          return res.status(500).json({
            message: "Failed to fetch attendance session",
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            message: "Attendance session not found",
          });
        }

        res.json({
          message: "Session found",
          session: results[0],
        });
      }
    );
  }
);

/*
==================================================
MARK ATTENDANCE
==================================================
*/

app.post(
  "/api/attendance",
  authenticateToken,
  authorizeRole("student"),
  (req, res) => {
    const { session_id } = req.body;
    const student_id = req.user.id;

    if (!session_id) {
      return res.status(400).json({
        message: "Session ID is required",
      });
    }

    const verificationSql = `
      SELECT
        attendance_sessions.id AS session_id,
        attendance_sessions.section AS session_section,

        DATE_FORMAT(
          attendance_sessions.class_date,
          '%Y-%m-%d'
        ) AS class_date,

        attendance_sessions.start_time,
        attendance_sessions.end_time,
        attendance_sessions.qr_validity,

        users.id AS student_id,
        users.section AS student_section,
        users.role AS student_role

      FROM attendance_sessions

      CROSS JOIN users

      WHERE attendance_sessions.id = ?
        AND users.id = ?
    `;

    db.query(
      verificationSql,
      [session_id, student_id],
      (err, results) => {
        if (err) {
          console.error("Attendance verification error:", err);

          return res.status(500).json({
            message: "Database error",
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            message: "Session or student not found",
          });
        }

        const record = results[0];

        if (record.student_role !== "student") {
          return res.status(403).json({
            message: "Only students can mark attendance",
          });
        }

        if (!record.student_section) {
          return res.status(400).json({
            message: "Student section is not set",
          });
        }

        if (record.student_section !== record.session_section) {
          return res.status(403).json({
            message:
              `Attendance denied. This session is for Section ${record.session_section}, but you are in Section ${record.student_section}.`,
          });
        }

        const now = Date.now();
        const indiaTime = getIndiaDateTime();

        const classDate = String(record.class_date).slice(0, 10);
        const classStartTime = String(record.start_time).slice(0, 8);
        const classEndTime = String(record.end_time).slice(0, 8);

        if (indiaTime.date !== classDate) {
          return res.status(403).json({
            message: "Attendance is not available for this class today.",
          });
        }

        const qrValidityMinutes = Number(record.qr_validity);

        if (
          !Number.isFinite(qrValidityMinutes) ||
          qrValidityMinutes <= 0
        ) {
          return res.status(500).json({
            message: "Invalid QR validity configured for this session.",
          });
        }

        // Convert scheduled class times into IST timestamps.
        const startTimestamp = indiaDateTimeToTimestamp(
          classDate,
          classStartTime
        );

        const endTimestamp = indiaDateTimeToTimestamp(
          classDate,
          classEndTime
        );

        if (
          !Number.isFinite(startTimestamp) ||
          !Number.isFinite(endTimestamp) ||
          endTimestamp <= startTimestamp
        ) {
          return res.status(500).json({
            message: "Invalid attendance session timing.",
          });
        }

        // Attendance cannot be marked before class starts.
        if (now < startTimestamp) {
          return res.status(403).json({
            message:
              `Class has not started yet. It starts at ${classStartTime}.`,
          });
        }

        // Attendance cannot be marked after class ends.
        if (now >= endTimestamp) {
          return res.status(403).json({
            message: "This class has already ended.",
          });
        }

        // QR validity starts at the scheduled class start time.
        const validityEndTimestamp =
          startTimestamp + qrValidityMinutes * 60 * 1000;

        // QR cannot remain valid beyond the class end time.
        const expiryTimestamp = Math.min(
          validityEndTimestamp,
          endTimestamp
        );

        if (now >= expiryTimestamp) {
          return res.status(410).json({
            message:
              "This QR code has expired. Please ask the teacher to generate a new session.",
          });
        }

        const attendanceSql = `
          INSERT INTO attendance_records
          (
            session_id,
            student_id
          )
          VALUES (?, ?)
        `;

        db.query(
          attendanceSql,
          [session_id, student_id],
          (err, result) => {
            if (err) {
              console.error("Attendance marking error:", err);

              if (err.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                  message: "Attendance already marked for this session",
                });
              }

              return res.status(500).json({
                message: "Failed to mark attendance",
              });
            }

            res.status(201).json({
              message: "Attendance marked successfully",
              attendanceId: result.insertId,
            });
          }
        );
      }
    );
  }
);

/*
==================================================
TEACHER DASHBOARD
==================================================
*/

app.get(
  "/api/teacher/dashboard/:teacherId",
  authenticateToken,
  authorizeRole("teacher"),
  authorizeTeacherId,
  (req, res) => {
    const teacherId = req.user.id;

    const teacherSql = `
      SELECT
        id,
        name,
        email,
        role
      FROM users
      WHERE id = ?
        AND role = 'teacher'
    `;

    db.query(teacherSql, [teacherId], (err, teacherResults) => {
      if (err) {
        console.error("Teacher dashboard teacher error:", err);

        return res.status(500).json({
          message: "Failed to fetch teacher information",
        });
      }

      if (teacherResults.length === 0) {
        return res.status(404).json({
          message: "Teacher not found",
        });
      }

      const teacher = teacherResults[0];

      const studentCountSql = `
        SELECT COUNT(DISTINCT users.id) AS total_students

        FROM users

        INNER JOIN attendance_sessions
          ON users.section = attendance_sessions.section

        WHERE users.role = 'student'
          AND attendance_sessions.teacher_id = ?
      `;

      db.query(
        studentCountSql,
        [teacherId],
        (err, studentCountResults) => {
          if (err) {
            console.error("Teacher student count error:", err);

            return res.status(500).json({
              message: "Failed to fetch student count",
            });
          }

          const totalStudents = Number(
            studentCountResults[0].total_students
          );

          const todaySessionsSql = `
            SELECT COUNT(*) AS total_sessions

            FROM attendance_sessions

            WHERE teacher_id = ?
              AND DATE(class_date) = CURDATE()
          `;

          db.query(
            todaySessionsSql,
            [teacherId],
            (err, todaySessionResults) => {
              if (err) {
                console.error("Today's session count error:", err);

                return res.status(500).json({
                  message: "Failed to fetch today's sessions",
                });
              }

              const todaySessions = Number(
                todaySessionResults[0].total_sessions
              );

              const todayAttendanceSql = `
                SELECT

                  COALESCE(
                    SUM(
                      (
                        SELECT COUNT(*)
                        FROM attendance_records ar
                        WHERE ar.session_id = attendance_sessions.id
                      )
                    ),
                    0
                  ) AS total_present,

                  COALESCE(
                    SUM(
                      (
                        SELECT COUNT(*)
                        FROM users u
                        WHERE u.role = 'student'
                          AND u.section = attendance_sessions.section
                      )
                    ),
                    0
                  ) AS total_expected

                FROM attendance_sessions

                WHERE attendance_sessions.teacher_id = ?
                  AND DATE(attendance_sessions.class_date) = CURDATE()
              `;

              db.query(
                todayAttendanceSql,
                [teacherId],
                (err, attendanceResults) => {
                  if (err) {
                    console.error("Today's attendance error:", err);

                    return res.status(500).json({
                      message: "Failed to calculate today's attendance",
                    });
                  }

                  const totalPresent = Number(
                    attendanceResults[0].total_present
                  );

                  const totalExpected = Number(
                    attendanceResults[0].total_expected
                  );

                  const todayAttendance =
                    totalExpected > 0
                      ? Math.round(
                          (totalPresent / totalExpected) * 100
                        )
                      : 0;

                  const recentSessionsSql = `
                    SELECT

                      attendance_sessions.id AS session_id,

                      attendance_sessions.section,

                      DATE_FORMAT(
                        attendance_sessions.class_date,
                        '%Y-%m-%d'
                      ) AS class_date,

                      attendance_sessions.start_time,
                      attendance_sessions.end_time,

                      subjects.name AS subject_name,
                      subjects.code AS subject_code,

                      (
                        SELECT COUNT(*)
                        FROM attendance_records ar
                        WHERE ar.session_id = attendance_sessions.id
                      ) AS present_count,

                      (
                        SELECT COUNT(*)
                        FROM users u
                        WHERE u.role = 'student'
                          AND u.section = attendance_sessions.section
                      ) AS total_students

                    FROM attendance_sessions

                    INNER JOIN subjects
                      ON attendance_sessions.subject_id = subjects.id

                    WHERE attendance_sessions.teacher_id = ?

                    ORDER BY
                      attendance_sessions.class_date DESC,
                      attendance_sessions.start_time DESC

                    LIMIT 5
                  `;

                  db.query(
                    recentSessionsSql,
                    [teacherId],
                    (err, recentSessions) => {
                      if (err) {
                        console.error("Recent sessions error:", err);

                        return res.status(500).json({
                          message: "Failed to fetch recent sessions",
                        });
                      }

                      const now = Date.now();

                      const formattedSessions = recentSessions.map(
                        (session) => {
                          const classDate = String(
                            session.class_date
                          ).slice(0, 10);

                          const classStart = indiaDateTimeToTimestamp(
                            classDate,
                            session.start_time
                          );

                          const classEnd = indiaDateTimeToTimestamp(
                            classDate,
                            session.end_time
                          );

                          let status = "Upcoming";

                          if (now >= classEnd) {
                            status = "Completed";
                          } else if (now >= classStart) {
                            status = "Active";
                          }

                          return {
                            ...session,

                            present_count: Number(
                              session.present_count
                            ),

                            total_students: Number(
                              session.total_students
                            ),

                            status,
                          };
                        }
                      );

                      res.json({
                        teacher: {
                          id: teacher.id,
                          name: teacher.name,
                          email: teacher.email,
                        },

                        statistics: {
                          total_students: totalStudents,
                          today_sessions: todaySessions,
                          today_attendance: todayAttendance,
                        },

                        recent_sessions: formattedSessions,
                      });
                    }
                  );
                }
              );
            }
          );
        }
      );
    });
  }
);

/*
==================================================
TEACHER STUDENTS
==================================================
*/

app.get(
  "/api/teacher/students/:teacherId",
  authenticateToken,
  authorizeRole("teacher"),
  authorizeTeacherId,
  (req, res) => {
    const teacherId = req.user.id;

    const studentsSql = `
      SELECT DISTINCT
        users.id,
        users.name,
        users.email,
        users.roll_number,
        users.section

      FROM users

      INNER JOIN attendance_sessions
        ON users.section = attendance_sessions.section

      WHERE users.role = 'student'
        AND attendance_sessions.teacher_id = ?

      ORDER BY
        users.section ASC,
        users.name ASC
    `;

    db.query(studentsSql, [teacherId], (err, students) => {
      if (err) {
        console.error("Teacher students fetch error:", err);

        return res.status(500).json({
          message: "Failed to fetch students",
        });
      }

      if (students.length === 0) {
        return res.json([]);
      }

      const attendanceSql = `
        SELECT
          users.id AS student_id,

          COUNT(
            DISTINCT attendance_sessions.id
          ) AS total_sessions,

          COUNT(
            DISTINCT attendance_records.session_id
          ) AS attended_sessions

        FROM users

        LEFT JOIN attendance_sessions
          ON attendance_sessions.teacher_id = ?
          AND attendance_sessions.section = users.section
          AND TIMESTAMP(
            attendance_sessions.class_date,
            attendance_sessions.end_time
          ) < NOW()

        LEFT JOIN attendance_records
          ON attendance_records.session_id = attendance_sessions.id
          AND attendance_records.student_id = users.id

        WHERE users.role = 'student'
          AND users.id IN (?)

        GROUP BY users.id
      `;

      db.query(
        attendanceSql,
        [teacherId, studentIds(students)],
        (err, attendanceResults) => {
          if (err) {
            console.error("Student attendance calculation error:", err);

            return res.status(500).json({
              message: "Failed to calculate student attendance",
            });
          }

          const formattedStudents = students.map((student) => {
            const attendanceRecord = attendanceResults.find(
              (record) =>
                Number(record.student_id) === Number(student.id)
            );

            const totalSessions = attendanceRecord
              ? Number(attendanceRecord.total_sessions)
              : 0;

            const attendedSessions = attendanceRecord
              ? Number(attendanceRecord.attended_sessions)
              : 0;

            const attendance =
              totalSessions > 0
                ? Math.round(
                    (attendedSessions / totalSessions) * 100
                  )
                : 0;

            return {
              id: student.id,
              name: student.name,
              email: student.email,
              rollNo: student.roll_number || "Not Added",
              section: student.section,
              attendance,
            };
          });

          res.json(formattedStudents);
        }
      );
    });
  }
);

/*
==================================================
TEACHER - STUDENT DETAILS
==================================================
*/

app.get(
  "/api/teacher/student/:studentId",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const { studentId } = req.params;
    const teacherId = req.user.id;

    const sql = `
      SELECT
        users.id,
        users.name,
        users.email,
        users.role,
        users.section,
        users.roll_number,
        users.branch,
        users.semester

      FROM users

      WHERE users.id = ?
        AND users.role = 'student'

        AND EXISTS (
          SELECT 1
          FROM attendance_sessions
          WHERE attendance_sessions.teacher_id = ?
            AND attendance_sessions.section = users.section
        )
    `;

    db.query(
      sql,
      [studentId, teacherId],
      (err, results) => {
        if (err) {
          console.error("Teacher student details error:", err);

          return res.status(500).json({
            message: "Failed to fetch student details",
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            message: "Student not found or not accessible",
          });
        }

        res.json({
          student: results[0],
        });
      }
    );
  }
);

/*
==================================================
DATABASE CHECK / REPORT SESSIONS
==================================================
*/

app.get(
  "/api/check-sessions",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const sql = `
      SELECT
        id,
        teacher_id,
        subject_id,
        section,
        class_date,
        start_time,
        end_time,
        qr_validity
      FROM attendance_sessions
      WHERE teacher_id = ?
      ORDER BY id DESC
    `;

    db.query(sql, [req.user.id], (err, results) => {
      if (err) {
        console.error("Session check error:", err);

        return res.status(500).json({
          message: "Failed to fetch sessions",
        });
      }

      res.json(results);
    });
  }
);

/*
==================================================
STUDENT ATTENDANCE DETAILS
==================================================
*/

app.get(
  "/api/attendance/student/:studentId/details",
  authenticateToken,
  authorizeRole("student"),
  authorizeOwnId("studentId"),
  (req, res) => {
    const studentId = req.user.id;

    const studentSql = `
      SELECT section
      FROM users
      WHERE id = ?
        AND role = 'student'
    `;

    db.query(studentSql, [studentId], (err, studentResults) => {
      if (err) {
        console.error("Student section error:", err);

        return res.status(500).json({
          message: "Failed to fetch student section",
        });
      }

      if (studentResults.length === 0) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      const studentSection = studentResults[0].section;

      if (!studentSection) {
        return res.status(400).json({
          message: "Student section is not set",
        });
      }

      const attendanceSql = `
        SELECT
          attendance_sessions.id AS session_id,

          DATE_FORMAT(
            attendance_sessions.class_date,
            '%Y-%m-%d'
          ) AS class_date,

          attendance_sessions.start_time,
          attendance_sessions.end_time,
          attendance_sessions.section,

          subjects.name AS subject_name,
          subjects.code AS subject_code,

          CASE
            WHEN attendance_records.id IS NULL
            THEN 'Absent'
            ELSE 'Present'
          END AS status

        FROM attendance_sessions

        INNER JOIN subjects
          ON attendance_sessions.subject_id = subjects.id

        LEFT JOIN attendance_records
          ON attendance_records.session_id = attendance_sessions.id
          AND attendance_records.student_id = ?

        WHERE attendance_sessions.section = ?

        ORDER BY
          attendance_sessions.class_date DESC,
          attendance_sessions.start_time DESC
      `;

      db.query(
        attendanceSql,
        [studentId, studentSection],
        (err, results) => {
          if (err) {
            console.error("Attendance details error:", err);

            return res.status(500).json({
              message: "Failed to fetch attendance details",
            });
          }

          res.json(results);
        }
      );
    });
  }
);

/*
==================================================
LIVE ATTENDANCE
==================================================
*/

app.get(
  "/api/attendance/session/:sessionId",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const { sessionId } = req.params;

    const sql = `
      SELECT
        attendance_records.id,
        attendance_records.student_id,
        users.name AS student_name,
        users.email AS student_email,
        attendance_records.marked_at

      FROM attendance_records

      INNER JOIN users
        ON attendance_records.student_id = users.id

      INNER JOIN attendance_sessions
        ON attendance_records.session_id = attendance_sessions.id

      WHERE attendance_records.session_id = ?
        AND attendance_sessions.teacher_id = ?

      ORDER BY attendance_records.marked_at ASC
    `;

    db.query(
      sql,
      [sessionId, req.user.id],
      (err, results) => {
        if (err) {
          console.error("Live attendance error:", err);

          return res.status(500).json({
            message: "Failed to fetch attendance",
          });
        }

        res.json(results);
      }
    );
  }
);

/*
==================================================
STUDENT ATTENDANCE
==================================================
*/

app.get(
  "/api/attendance/student/:studentId",
  authenticateToken,
  authorizeRole("student"),
  authorizeOwnId("studentId"),
  (req, res) => {
    const studentId = req.user.id;

    const sql = `
      SELECT
        attendance_records.id,
        attendance_records.session_id,
        attendance_records.marked_at,

        attendance_sessions.class_date,
        attendance_sessions.start_time,
        attendance_sessions.end_time,
        attendance_sessions.section,

        subjects.name AS subject_name,
        subjects.code AS subject_code

      FROM attendance_records

      INNER JOIN attendance_sessions
        ON attendance_records.session_id = attendance_sessions.id

      INNER JOIN subjects
        ON attendance_sessions.subject_id = subjects.id

      WHERE attendance_records.student_id = ?

      ORDER BY
        attendance_sessions.class_date DESC,
        attendance_sessions.start_time DESC
    `;

    db.query(sql, [studentId], (err, results) => {
      if (err) {
        console.error("Student attendance error:", err);

        return res.status(500).json({
          message: "Failed to fetch student attendance",
        });
      }

      res.json(results);
    });
  }
);

/*
==================================================
GET STUDENT COUNT BY SECTION
==================================================
*/

app.get(
  "/api/students/count/:section",
  authenticateToken,
  authorizeRole("teacher"),
  (req, res) => {
    const { section } = req.params;

    const sql = `
      SELECT COUNT(*) AS total
      FROM users
      WHERE role = 'student'
        AND section = ?
    `;

    db.query(sql, [section], (err, results) => {
      if (err) {
        console.error("Student count error:", err);

        return res.status(500).json({
          message: "Failed to get student count",
        });
      }

      res.json({
        section,
        total: results[0].total,
      });
    });
  }
);

/*
==================================================
HELPER FUNCTION
==================================================
*/

function studentIds(students) {
  return students.map(
    (student) => student.id
  );
}

/*
==================================================
SERVER
==================================================
*/

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  );
});