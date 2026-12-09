
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
});

db.connect((err) => {
  if (err) {
    console.error(
      "MySQL connection failed:",
      err.message
    );
    return;
  }

  console.log("MySQL connected successfully!");
});

app.get("/", (req, res) => {
  res.send("SmartAttend Backend is running!");
});

app.get("/api/users", (req, res) => {
  const sql = "SELECT * FROM users";

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);

      return res.status(500).json({
        message: "Database error",
      });
    }

    res.json(results);
  });
});

app.get("/api/db-info", (req, res) => {
  const sql = `
    SELECT
      DATABASE() AS database_name,
      @@hostname AS hostname,
      @@port AS port,
      @@datadir AS data_directory
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);

      return res.status(500).json({
        message: "Database error",
      });
    }

    res.json(results[0]);
  });
});

/*
==================================================
REGISTER
==================================================
*/

app.post("/api/register", (req, res) => {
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
      password,
      role,
      userSection,
    ],
    (err, result) => {
      if (err) {
        console.error(
          "Registration error:",
          err
        );

        return res.status(500).json({
          message: "Registration failed",
          error: err.message,
        });
      }

      res.status(201).json({
        message: "User registered successfully",
        userId: result.insertId,
      });
    }
  );
});

/*
==================================================
LOGIN
==================================================
*/

app.post("/api/login", (req, res) => {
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
      role,
      section,
      roll_number,
      branch,
      semester
    FROM users
    WHERE email = ? AND password = ?
  `;

  db.query(
    sql,
    [email, password],
    (err, results) => {
      if (err) {
        console.error(
          "Login error:",
          err
        );

        return res.status(500).json({
          message: "Login failed",
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      res.json({
        message: "Login successful",
        user: results[0],
      });
    }
  );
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
  (req, res) => {
    const { studentId } = req.params;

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

    db.query(
      sql,
      [studentId],
      (err, results) => {
        if (err) {
          console.error(
            "Student profile fetch error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch student profile",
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
      }
    );
  }
);

/*
UPDATE STUDENT PROFILE
*/

app.put(
  "/api/student/profile/:studentId",
  (req, res) => {
    const { studentId } = req.params;

    const {
      roll_number,
      branch,
      semester,
    } = req.body;

    if (
      !roll_number ||
      !branch ||
      !semester
    ) {
      return res.status(400).json({
        message:
          "Roll number, branch and semester are required",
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
          console.error(
            "Student profile update error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to update student profile",
          });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            message: "Student not found",
          });
        }

        res.json({
          message:
            "Student profile updated successfully",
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

app.put("/api/users/:id/section", (req, res) => {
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

  db.query(
    sql,
    [section, id],
    (err, result) => {
      if (err) {
        console.error(
          "Section update error:",
          err
        );

        return res.status(500).json({
          message: "Failed to update section",
          error: err.message,
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      res.json({
        message:
          "Student section updated successfully",
        id: Number(id),
        section,
      });
    }
  );
});

/*
==================================================
CREATE ATTENDANCE SESSION
==================================================
*/

app.post("/api/sessions", (req, res) => {
  const {
    teacher_id,
    subject_id,
    section,
    class_date,
    start_time,
    end_time,
    qr_validity,
  } = req.body;

  if (
    !teacher_id ||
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
        console.error(
          "Session creation error:",
          err
        );

        return res.status(500).json({
          message:
            "Failed to create attendance session",
        });
      }

      res.status(201).json({
        message:
          "Attendance session created successfully",
        sessionId: result.insertId,
      });
    }
  );
});

/*
==================================================
GET ATTENDANCE SESSION BY ID
==================================================
*/

app.get("/api/sessions/:id", (req, res) => {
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
  `;

  db.query(
    sql,
    [sessionId],
    (err, results) => {
      if (err) {
        console.error(
          "Session fetch error:",
          err
        );

        return res.status(500).json({
          message:
            "Failed to fetch attendance session",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message:
            "Attendance session not found",
        });
      }

      res.json({
        message: "Session found",
        session: results[0],
      });
    }
  );
});

/*
==================================================
MARK ATTENDANCE
==================================================
*/

app.post("/api/attendance", (req, res) => {
  const {
    session_id,
    student_id,
  } = req.body;

  if (!session_id || !student_id) {
    return res.status(400).json({
      message:
        "Session ID and student ID are required",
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
      attendance_sessions.created_at,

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
        console.error(
          "Attendance verification error:",
          err
        );

        return res.status(500).json({
          message: "Database error",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message:
            "Session or student not found",
        });
      }

      const record = results[0];

      if (record.student_role !== "student") {
        return res.status(403).json({
          message:
            "Only students can mark attendance",
        });
      }

      if (!record.student_section) {
        return res.status(400).json({
          message:
            "Student section is not set",
        });
      }

      if (
        record.student_section !==
        record.session_section
      ) {
        return res.status(403).json({
          message:
            `Attendance denied. This session is for Section ${record.session_section}, but you are in Section ${record.student_section}.`,
        });
      }

      const createdAt =
        new Date(record.created_at);

      const now = new Date();

      const qrValidityMinutes =
        Number(record.qr_validity);

      const expiryTime =
        new Date(
          createdAt.getTime() +
            qrValidityMinutes * 60 * 1000
        );

      if (now > expiryTime) {
        return res.status(410).json({
          message:
            "This QR code has expired. Please ask the teacher to generate a new session.",
        });
      }

      // Get the current date and time in Indian Standard Time.
      const indiaDateTime = new Intl.DateTimeFormat(
        "en-GB",
        {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23",
        }
      ).formatToParts(now);

      const getPart = (type) =>
        indiaDateTime.find(
          (part) => part.type === type
        ).value;

      const currentDate =
        `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

      const currentTime =
        `${getPart("hour")}:${getPart("minute")}:${getPart("second")}`;

      const classDate = record.class_date;

      if (currentDate !== classDate) {
        return res.status(403).json({
          message:
            "Attendance is not available for this class today.",
        });
      }

      if (
        currentTime <
        record.start_time
      ) {
        return res.status(403).json({
          message:
            `Class has not started yet. It starts at ${record.start_time}.`,
        });
      }

      if (
        currentTime >
        record.end_time
      ) {
        return res.status(403).json({
          message:
            "This class has already ended.",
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
            console.error(
              "Attendance marking error:",
              err
            );

            if (
              err.code ===
              "ER_DUP_ENTRY"
            ) {
              return res.status(409).json({
                message:
                  "Attendance already marked for this session",
              });
            }

            return res.status(500).json({
              message:
                "Failed to mark attendance",
            });
          }

          res.status(201).json({
            message:
              "Attendance marked successfully",
            attendanceId:
              result.insertId,
          });
        }
      );
    }
  );
});

/*
==================================================
TEACHER DASHBOARD
==================================================
*/

app.get(
  "/api/teacher/dashboard/:teacherId",
  (req, res) => {
    const { teacherId } = req.params;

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

    db.query(
      teacherSql,
      [teacherId],
      (err, teacherResults) => {
        if (err) {
          console.error(
            "Teacher dashboard teacher error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch teacher information",
          });
        }

        if (teacherResults.length === 0) {
          return res.status(404).json({
            message: "Teacher not found",
          });
        }

        const teacher =
          teacherResults[0];

        const studentCountSql = `
          SELECT COUNT(DISTINCT users.id) AS total_students

          FROM users

          INNER JOIN attendance_sessions
            ON users.section =
               attendance_sessions.section

          WHERE users.role = 'student'
            AND attendance_sessions.teacher_id = ?
        `;

        db.query(
          studentCountSql,
          [teacherId],
          (err, studentCountResults) => {
            if (err) {
              console.error(
                "Teacher student count error:",
                err
              );

              return res.status(500).json({
                message:
                  "Failed to fetch student count",
              });
            }

            const totalStudents =
              Number(
                studentCountResults[0]
                  .total_students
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
                  console.error(
                    "Today's session count error:",
                    err
                  );

                  return res.status(500).json({
                    message:
                      "Failed to fetch today's sessions",
                  });
                }

                const todaySessions =
                  Number(
                    todaySessionResults[0]
                      .total_sessions
                  );

                const todayAttendanceSql = `
                  SELECT

                    COALESCE(
                      SUM(
                        (
                          SELECT COUNT(*)
                          FROM attendance_records ar
                          WHERE ar.session_id =
                                attendance_sessions.id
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
                            AND u.section =
                                attendance_sessions.section
                        )
                      ),
                      0
                    ) AS total_expected

                  FROM attendance_sessions

                  WHERE attendance_sessions.teacher_id = ?
                    AND DATE(
                      attendance_sessions.class_date
                    ) = CURDATE()
                `;

                db.query(
                  todayAttendanceSql,
                  [teacherId],
                  (err, attendanceResults) => {
                    if (err) {
                      console.error(
                        "Today's attendance error:",
                        err
                      );

                      return res.status(500).json({
                        message:
                          "Failed to calculate today's attendance",
                      });
                    }

                    const totalPresent =
                      Number(
                        attendanceResults[0]
                          .total_present
                      );

                    const totalExpected =
                      Number(
                        attendanceResults[0]
                          .total_expected
                      );

                    const todayAttendance =
                      totalExpected > 0
                        ? Math.round(
                            (totalPresent /
                              totalExpected) *
                              100
                          )
                        : 0;

                    const recentSessionsSql = `
                      SELECT

                        attendance_sessions.id
                          AS session_id,

                        attendance_sessions.section,

                        DATE_FORMAT(
                          attendance_sessions.class_date,
                          '%Y-%m-%d'
                        ) AS class_date,

                        attendance_sessions.start_time,
                        attendance_sessions.end_time,

                        subjects.name
                          AS subject_name,

                        subjects.code
                          AS subject_code,

                        (
                          SELECT COUNT(*)
                          FROM attendance_records ar
                          WHERE ar.session_id =
                                attendance_sessions.id
                        ) AS present_count,

                        (
                          SELECT COUNT(*)
                          FROM users u
                          WHERE u.role = 'student'
                            AND u.section =
                                attendance_sessions.section
                        ) AS total_students

                      FROM attendance_sessions

                      INNER JOIN subjects
                        ON attendance_sessions.subject_id =
                           subjects.id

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
                          console.error(
                            "Recent sessions error:",
                            err
                          );

                          return res.status(500).json({
                            message:
                              "Failed to fetch recent sessions",
                          });
                        }

                        const now =
                          new Date();

                        const formattedSessions =
                          recentSessions.map(
                            (session) => {
                              const classStart =
                                new Date(
                                  `${session.class_date}T${session.start_time}`
                                );

                              const classEnd =
                                new Date(
                                  `${session.class_date}T${session.end_time}`
                                );

                              let status =
                                "Upcoming";

                              if (
                                now >=
                                classEnd
                              ) {
                                status =
                                  "Completed";
                              } else if (
                                now >=
                                classStart
                              ) {
                                status =
                                  "Active";
                              }

                              return {
                                ...session,

                                present_count:
                                  Number(
                                    session.present_count
                                  ),

                                total_students:
                                  Number(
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
                            total_students:
                              totalStudents,

                            today_sessions:
                              todaySessions,

                            today_attendance:
                              todayAttendance,
                          },

                          recent_sessions:
                            formattedSessions,
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      }
    );
  }
);

/*
==================================================
TEACHER STUDENTS
==================================================
*/

app.get(
  "/api/teacher/students/:teacherId",
  (req, res) => {
    const { teacherId } = req.params;

    const studentsSql = `
      SELECT DISTINCT
        users.id,
        users.name,
        users.email,
        users.roll_number,
        users.section

      FROM users

      INNER JOIN attendance_sessions
        ON users.section =
           attendance_sessions.section

      WHERE users.role = 'student'
        AND attendance_sessions.teacher_id = ?

      ORDER BY
        users.section ASC,
        users.name ASC
    `;

    db.query(
      studentsSql,
      [teacherId],
      (err, students) => {
        if (err) {
          console.error(
            "Teacher students fetch error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch students",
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
            AND attendance_sessions.section =
                users.section

            AND TIMESTAMP(
              attendance_sessions.class_date,
              attendance_sessions.end_time
            ) < NOW()

          LEFT JOIN attendance_records
            ON attendance_records.session_id =
               attendance_sessions.id

            AND attendance_records.student_id =
                users.id

          WHERE users.role = 'student'
            AND users.id IN (?)

          GROUP BY
            users.id
        `;

        db.query(
          attendanceSql,
          [teacherId, studentIds(students)],
          (err, attendanceResults) => {
            if (err) {
              console.error(
                "Student attendance calculation error:",
                err
              );

              return res.status(500).json({
                message:
                  "Failed to calculate student attendance",
              });
            }

            const formattedStudents =
              students.map(
                (student) => {
                  const attendanceRecord =
                    attendanceResults.find(
                      (record) =>
                        Number(
                          record.student_id
                        ) ===
                        Number(student.id)
                    );

                  const totalSessions =
                    attendanceRecord
                      ? Number(
                          attendanceRecord.total_sessions
                        )
                      : 0;

                  const attendedSessions =
                    attendanceRecord
                      ? Number(
                          attendanceRecord.attended_sessions
                        )
                      : 0;

                  const attendance =
                    totalSessions > 0
                      ? Math.round(
                          (attendedSessions /
                            totalSessions) *
                            100
                        )
                      : 0;

                  return {
                    id: student.id,

                    name: student.name,

                    email: student.email,

                    rollNo:
                      student.roll_number ||
                      "Not Added",

                    section:
                      student.section,

                    attendance,
                  };
                }
              );

            res.json(
              formattedStudents
            );
          }
        );
      }
    );
  }
);

/*
==================================================
TEACHER - STUDENT DETAILS
==================================================
*/

app.get(
  "/api/teacher/student/:studentId",
  (req, res) => {
    const { studentId } = req.params;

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

    db.query(
      sql,
      [studentId],
      (err, results) => {
        if (err) {
          console.error(
            "Teacher student details error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch student details",
          });
        }

        if (results.length === 0) {
          return res.status(404).json({
            message: "Student not found",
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
DATABASE CHECK
==================================================
*/

app.get("/api/check-sessions", (req, res) => {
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
    ORDER BY id DESC
  `;

  db.query(
    sql,
    (err, results) => {
      if (err) {
        console.error(
          "Session check error:",
          err
        );

        return res.status(500).json({
          message:
            "Failed to fetch sessions",
          error: err.message,
        });
      }

      res.json(results);
    }
  );
});

app.get("/api/check-attendance", (req, res) => {
  const sql = `
    SELECT
      id,
      session_id,
      student_id,
      marked_at
    FROM attendance_records
    ORDER BY id DESC
  `;

  db.query(
    sql,
    (err, results) => {
      if (err) {
        console.error(
          "Attendance check error:",
          err
        );

        return res.status(500).json({
          message:
            "Failed to fetch attendance",
          error: err.message,
        });
      }

      res.json(results);
    }
  );
});

/*
==================================================
STUDENT ATTENDANCE DETAILS
==================================================
*/

app.get(
  "/api/attendance/student/:studentId/details",
  (req, res) => {
    const { studentId } = req.params;

    const studentSql = `
      SELECT section
      FROM users
      WHERE id = ?
        AND role = 'student'
    `;

    db.query(
      studentSql,
      [studentId],
      (err, studentResults) => {
        if (err) {
          console.error(
            "Student section error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch student section",
          });
        }

        if (studentResults.length === 0) {
          return res.status(404).json({
            message: "Student not found",
          });
        }

        const studentSection =
          studentResults[0].section;

        if (!studentSection) {
          return res.status(400).json({
            message:
              "Student section is not set",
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
            ON attendance_sessions.subject_id =
               subjects.id

          LEFT JOIN attendance_records
            ON attendance_records.session_id =
               attendance_sessions.id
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
              console.error(
                "Attendance details error:",
                err
              );

              return res.status(500).json({
                message:
                  "Failed to fetch attendance details",
              });
            }

            res.json(results);
          }
        );
      }
    );
  }
);

/*
==================================================
LIVE ATTENDANCE
==================================================
*/

app.get(
  "/api/attendance/session/:sessionId",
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
        ON attendance_records.student_id =
           users.id

      WHERE attendance_records.session_id = ?

      ORDER BY attendance_records.marked_at ASC
    `;

    db.query(
      sql,
      [sessionId],
      (err, results) => {
        if (err) {
          console.error(
            "Live attendance error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch attendance",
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
  (req, res) => {
    const { studentId } = req.params;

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
        ON attendance_records.session_id =
           attendance_sessions.id

      INNER JOIN subjects
        ON attendance_sessions.subject_id =
           subjects.id

      WHERE attendance_records.student_id = ?

      ORDER BY
        attendance_sessions.class_date DESC,
        attendance_sessions.start_time DESC
    `;

    db.query(
      sql,
      [studentId],
      (err, results) => {
        if (err) {
          console.error(
            "Student attendance error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to fetch student attendance",
          });
        }

        res.json(results);
      }
    );
  }
);

/*
==================================================
GET STUDENT COUNT BY SECTION
==================================================
*/

app.get(
  "/api/students/count/:section",
  (req, res) => {
    const { section } = req.params;

    const sql = `
      SELECT COUNT(*) AS total
      FROM users
      WHERE role = 'student'
        AND section = ?
    `;

    db.query(
      sql,
      [section],
      (err, results) => {
        if (err) {
          console.error(
            "Student count error:",
            err
          );

          return res.status(500).json({
            message:
              "Failed to get student count",
          });
        }

        res.json({
          section,
          total: results[0].total,
        });
      }
    );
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

const PORT =
  process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  );
});
