
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Users,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import API_BASE_URL from "../api";

function Reports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [overallAttendance, setOverallAttendance] =
    useState(0);

  const [totalPresent, setTotalPresent] =
    useState(0);

  const [totalAbsent, setTotalAbsent] =
    useState(0);

  const [totalStudents, setTotalStudents] =
    useState(0);

  const [subjects, setSubjects] = useState([]);

  const [studentReports, setStudentReports] =
    useState([]);

  const [lowAttendance, setLowAttendance] =
    useState([]);

  // Filters
  const [selectedSection, setSelectedSection] =
    useState("all");

  const [selectedSubject, setSelectedSubject] =
    useState("all");

  // Raw report data
  const [reportData, setReportData] = useState({
    students: [],
    sessions: [],
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      /*
      ================================================
      GET LOGGED-IN TEACHER
      ================================================
      */

      const savedUser =
        sessionStorage.getItem("user");

      const token =
        sessionStorage.getItem("token");

      if (!savedUser || !token) {
        setError("Please login again.");
        setLoading(false);
        return;
      }

      let user;

      try {
        user = JSON.parse(savedUser);
      } catch (error) {
        console.error(
          "Invalid stored user:",
          error
        );

        sessionStorage.removeItem("user");
        sessionStorage.removeItem("token");

        setError("Please login again.");
        setLoading(false);
        return;
      }

      if (!user.id) {
        setError(
          "Teacher information not found."
        );
        setLoading(false);
        return;
      }

      if (user.role !== "teacher") {
        setError(
          "Only teachers can view reports."
        );
        setLoading(false);
        return;
      }

      /*
      ================================================
      GET THIS TEACHER'S STUDENTS
      ================================================
      */

      const studentsResponse = await fetch(
        `${API_BASE_URL}/api/teacher/students/${user.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!studentsResponse.ok) {
        throw new Error(
          "Failed to fetch students"
        );
      }

      const students =
        await studentsResponse.json();

      /*
      ================================================
      GET ALL SESSIONS
      ================================================
      */

      const sessionsResponse = await fetch(
        `${API_BASE_URL}/api/check-sessions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!sessionsResponse.ok) {
        throw new Error(
          "Failed to fetch sessions"
        );
      }

      const allSessions =
        await sessionsResponse.json();

      /*
      ================================================
      ONLY THIS TEACHER'S SESSIONS
      ================================================
      */

      const teacherSessions =
        allSessions.filter(
          (session) =>
            Number(session.teacher_id) ===
            Number(user.id)
        );

      /*
      ================================================
      NO SESSIONS
      ================================================
      */

      if (teacherSessions.length === 0) {
        setReportData({
          students: Array.isArray(students)
            ? students
            : [],
          sessions: [],
        });

        setLoading(false);
        return;
      }

      /*
      ================================================
      GET ATTENDANCE FOR EACH SESSION
      ================================================
      */

      const sessionData =
        await Promise.all(
          teacherSessions.map(
            async (session) => {
              let details = null;
              let attendance = [];

              /*
              ----------------------------------------
              GET SESSION DETAILS
              ----------------------------------------
              */

              try {
                const detailsResponse =
                  await fetch(
                    `${API_BASE_URL}/api/sessions/${session.id}`,
                    {
                      headers: {
                        Authorization: `Bearer ${token}`,
                      },
                    }
                  );

                if (
                  detailsResponse.ok
                ) {
                  const data =
                    await detailsResponse.json();

                  details = data.session;
                }
              } catch (err) {
                console.error(
                  "Session details error:",
                  err
                );
              }

              /*
              ----------------------------------------
              GET SESSION ATTENDANCE
              ----------------------------------------
              */

              try {
                const attendanceResponse =
                  await fetch(
                    `${API_BASE_URL}/api/attendance/session/${session.id}`,
                    {
                      headers: {
                        Authorization: `Bearer ${token}`,
                      },
                    }
                  );

                if (
                  attendanceResponse.ok
                ) {
                  const data =
                    await attendanceResponse.json();

                  attendance =
                    Array.isArray(data)
                      ? data
                      : data.attendance ||
                        data.records ||
                        [];
                }
              } catch (err) {
                console.error(
                  "Attendance fetch error:",
                  err
                );
              }

              return {
                ...session,
                ...details,
                attendance,
              };
            }
          )
        );

      setReportData({
        students: Array.isArray(students)
          ? students
          : [],
        sessions: sessionData,
      });
    } catch (err) {
      console.error(
        "Reports loading error:",
        err
      );

      setError(
        "Unable to load attendance reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /*
  ====================================================
  CALCULATE REPORTS BASED ON FILTERS
  ====================================================
  */

  const calculateReports = useCallback(() => {
    const {
      students,
      sessions,
    } = reportData;

    /*
    ================================================
    FILTER SESSIONS
    ================================================
    */

    const filteredSessions =
      sessions.filter((session) => {
        const sectionMatch =
          selectedSection === "all" ||
          session.section ===
            selectedSection;

        const subjectName =
          session.subject_name ||
          "Unknown Subject";

        const subjectMatch =
          selectedSubject === "all" ||
          subjectName === selectedSubject;

        return (
          sectionMatch &&
          subjectMatch
        );
      });

    /*
    ================================================
    FIND STUDENTS FOR FILTER
    ================================================
    */

    let filteredStudents = students;

    if (selectedSection !== "all") {
      filteredStudents =
        filteredStudents.filter(
          (student) =>
            student.section ===
            selectedSection
        );
    } else {
      const sessionSections = [
        ...new Set(
          filteredSessions.map(
            (session) =>
              session.section
          )
        ),
      ];

      filteredStudents =
        filteredStudents.filter(
          (student) =>
            sessionSections.includes(
              student.section
            )
        );
    }

    /*
    ================================================
    OVERALL ATTENDANCE
    ================================================
    */

    let presentCount = 0;
    let absentCount = 0;

    filteredSessions.forEach(
      (session) => {
        const sectionStudents =
          filteredStudents.filter(
            (student) =>
              student.section ===
              session.section
          );

        const sectionTotal =
          sectionStudents.length;

        const present =
          session.attendance.length;

        const absent =
          Math.max(
            sectionTotal - present,
            0
          );

        presentCount += present;
        absentCount += absent;
      }
    );

    const totalClasses =
      presentCount + absentCount;

    const overall =
      totalClasses > 0
        ? Math.round(
            (presentCount /
              totalClasses) *
              100
          )
        : 0;

    setOverallAttendance(overall);
    setTotalPresent(presentCount);
    setTotalAbsent(absentCount);

    /*
    ================================================
    TOTAL STUDENTS
    ================================================
    */

    setTotalStudents(
      filteredStudents.length
    );

    /*
    ================================================
    SUBJECT-WISE ATTENDANCE
    ================================================
    */

    const subjectMap = {};

    filteredSessions.forEach(
      (session) => {
        const subjectName =
          session.subject_name ||
          "Unknown Subject";

        if (!subjectMap[subjectName]) {
          subjectMap[subjectName] = {
            present: 0,
            total: 0,
          };
        }

        const sectionStudents =
          filteredStudents.filter(
            (student) =>
              student.section ===
              session.section
          );

        subjectMap[subjectName].present +=
          session.attendance.length;

        subjectMap[subjectName].total +=
          sectionStudents.length;
      }
    );

    const subjectReports =
      Object.entries(
        subjectMap
      ).map(
        ([name, data]) => ({
          name,
          attendance:
            data.total > 0
              ? Math.round(
                  (data.present /
                    data.total) *
                    100
                )
              : 0,
        })
      );

    setSubjects(subjectReports);

    /*
    ================================================
    STUDENT-WISE ATTENDANCE
    ================================================
    */

    const studentMap = {};

    filteredStudents.forEach(
      (student) => {
        studentMap[student.id] = {
          id: student.id,
          name: student.name,
          email: student.email,
          section:
            student.section,
          present: 0,
          total: 0,
        };
      }
    );

    filteredSessions.forEach(
      (session) => {
        const sectionStudents =
          filteredStudents.filter(
            (student) =>
              student.section ===
              session.section
          );

        const presentStudentIds =
          new Set(
            session.attendance.map(
              (record) =>
                Number(
                  record.student_id
                )
            )
          );

        sectionStudents.forEach(
          (student) => {
            if (!studentMap[student.id]) {
              return;
            }

            studentMap[
              student.id
            ].total += 1;

            if (
              presentStudentIds.has(
                Number(student.id)
              )
            ) {
              studentMap[
                student.id
              ].present += 1;
            }
          }
        );
      }
    );

    const calculatedStudentReports =
      Object.values(
        studentMap
      )
        .map((student) => {
          const percentage =
            student.total > 0
              ? Math.round(
                  (student.present /
                    student.total) *
                    100
                )
              : 0;

          return {
            ...student,
            attendance:
              percentage,
          };
        })
        .filter(
          (student) =>
            student.total > 0
        )
        .sort(
          (a, b) =>
            b.attendance -
            a.attendance
        );

    setStudentReports(
      calculatedStudentReports
    );

    /*
    ================================================
    LOW ATTENDANCE
    ================================================
    */

    const lowAttendanceStudents =
      calculatedStudentReports
        .filter(
          (student) =>
            student.attendance < 75
        )
        .sort(
          (a, b) =>
            a.attendance -
            b.attendance
        );

    setLowAttendance(
      lowAttendanceStudents
    );
  }, [reportData, selectedSection, selectedSubject]);

  /*
  ====================================================
  LOAD AND RECALCULATE REPORTS
  ====================================================
  */

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadReports();
    }, 0);

    return () => clearTimeout(timeout);
  }, [loadReports]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      calculateReports();
    }, 0);

    return () => clearTimeout(timeout);
  }, [calculateReports]);

  /*
  ====================================================
  EXPORT CSV
  ====================================================
  */

  const exportCSV = () => {
    if (studentReports.length === 0) {
      alert(
        "No attendance data available to export."
      );
      return;
    }

    const headers = [
      "Student Name",
      "Email",
      "Section",
      "Present",
      "Total Classes",
      "Attendance %",
    ];

    const rows =
      studentReports.map(
        (student) => [
          student.name,
          student.email,
          student.section,
          student.present,
          student.total,
          student.attendance,
        ]
      );

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value).replace(
                /"/g,
                '""'
              )}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      [csvContent],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    const sectionName =
      selectedSection === "all"
        ? "all-sections"
        : `section-${selectedSection}`;

    const subjectName =
      selectedSubject === "all"
        ? "all-subjects"
        : selectedSubject
            .replace(
              /[^a-zA-Z0-9]+/g,
              "-"
            )
            .replace(
              /-+/g,
              "-"
            )
            .replace(
              /^-|-$/g,
              ""
            );

    link.download =
      `attendance-report-${sectionName}-${subjectName}.csv`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  /*
  ====================================================
  SUBJECT OPTIONS
  ====================================================
  */

  const subjectOptions = [
    ...new Set(
      reportData.sessions
        .map(
          (session) =>
            session.subject_name
        )
        .filter(Boolean)
    ),
  ];

  return (
    <div className="reports-page">
      <div className="reports-container">

        <Link
          to="/teacher"
          className="reports-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="reports-header">

          <div>
            <h1>
              Attendance Reports
            </h1>

            <p>
              Analyze attendance performance
              across your classes.
            </p>
          </div>

          {/* EXPORT BUTTON */}

          <button
            onClick={exportCSV}
            style={{
              padding: "11px 18px",
              border: "none",
              borderRadius: "8px",
              background: "#2563eb",
              color: "white",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Export CSV
          </button>

        </div>

        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "50px",
            }}
          >
            Loading reports...
          </div>
        )}

        {error && (
          <div
            style={{
              textAlign: "center",
              padding: "30px",
              color: "#dc2626",
            }}
          >
            {error}
          </div>
        )}

        {!loading &&
          !error && (
            <>
              {/* FILTERS */}

              <section
                className="report-section"
                style={{
                  marginBottom: "24px",
                }}
              >
                <div className="report-section-header">

                  <div>
                    <h2>
                      Report Filters
                    </h2>

                    <p>
                      Filter attendance
                      reports by section
                      or subject.
                    </p>
                  </div>

                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "16px",
                    flexWrap: "wrap",
                    marginTop: "20px",
                  }}
                >

                  {/* SECTION FILTER */}

                  <div
                    style={{
                      flex: "1",
                      minWidth: "220px",
                    }}
                  >
                    <label
                      style={{
                        display:
                          "block",
                        marginBottom:
                          "8px",
                        fontWeight:
                          "600",
                      }}
                    >
                      Section
                    </label>

                    <select
                      value={
                        selectedSection
                      }
                      onChange={(e) =>
                        setSelectedSection(
                          e.target.value
                        )
                      }
                      style={{
                        width: "100%",
                        padding:
                          "11px 12px",
                        borderRadius:
                          "8px",
                        border:
                          "1px solid #d1d5db",
                        fontSize:
                          "14px",
                        background:
                          "white",
                      }}
                    >
                      <option value="all">
                        All Sections
                      </option>

                      <option value="A">
                        Section A
                      </option>

                      <option value="B">
                        Section B
                      </option>

                      <option value="C">
                        Section C
                      </option>
                    </select>

                  </div>

                  {/* SUBJECT FILTER */}

                  <div
                    style={{
                      flex: "1",
                      minWidth: "220px",
                    }}
                  >
                    <label
                      style={{
                        display:
                          "block",
                        marginBottom:
                          "8px",
                        fontWeight:
                          "600",
                      }}
                    >
                      Subject
                    </label>

                    <select
                      value={
                        selectedSubject
                      }
                      onChange={(e) =>
                        setSelectedSubject(
                          e.target.value
                        )
                      }
                      style={{
                        width: "100%",
                        padding:
                          "11px 12px",
                        borderRadius:
                          "8px",
                        border:
                          "1px solid #d1d5db",
                        fontSize:
                          "14px",
                        background:
                          "white",
                      }}
                    >
                      <option value="all">
                        All Subjects
                      </option>

                      {subjectOptions.map(
                        (subject) => (
                          <option
                            key={subject}
                            value={subject}
                          >
                            {subject}
                          </option>
                        )
                      )}
                    </select>

                  </div>

                </div>
              </section>

              {/* Overview */}

              <section className="report-stats">

                <div className="report-stat-card">

                  <div className="report-stat-icon blue">
                    <BarChart3
                      size={24}
                    />
                  </div>

                  <div>
                    <span>
                      Overall Attendance
                    </span>

                    <strong>
                      {overallAttendance}%
                    </strong>
                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon green">
                    <CheckCircle
                      size={24}
                    />
                  </div>

                  <div>
                    <span>
                      Present
                    </span>

                    <strong>
                      {totalPresent}
                    </strong>
                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon red">
                    <XCircle
                      size={24}
                    />
                  </div>

                  <div>
                    <span>
                      Absent
                    </span>

                    <strong>
                      {totalAbsent}
                    </strong>
                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon yellow">
                    <Users
                      size={24}
                    />
                  </div>

                  <div>
                    <span>
                      Total Students
                    </span>

                    <strong>
                      {totalStudents}
                    </strong>
                  </div>

                </div>

              </section>

              {/* Subject Reports */}

              <section className="report-section">

                <div className="report-section-header">

                  <h2>
                    Subject-wise Attendance
                  </h2>

                </div>

                {subjects.length ===
                0 ? (
                  <p>
                    No subject attendance
                    data available yet.
                  </p>
                ) : (
                  <div className="subject-report-list">

                    {subjects.map(
                      (subject) => (
                        <div
                          className="subject-report"
                          key={
                            subject.name
                          }
                        >

                          <div className="subject-report-info">

                            <strong>
                              {
                                subject.name
                              }
                            </strong>

                            <span>
                              {
                                subject.attendance
                              }%
                            </span>

                          </div>

                          <div className="report-progress">

                            <div
                              className="report-progress-fill"
                              style={{
                                width: `${subject.attendance}%`,
                              }}
                            ></div>

                          </div>

                        </div>
                      )
                    )}

                  </div>
                )}

              </section>

              {/* Student-wise Reports */}

              <section className="report-section">

                <div className="report-section-header">

                  <div>
                    <h2>
                      Student-wise Attendance
                    </h2>

                    <p>
                      Attendance performance
                      of students in your
                      classes.
                    </p>
                  </div>

                </div>

                {studentReports.length ===
                0 ? (
                  <p>
                    No student attendance
                    data available yet.
                  </p>
                ) : (
                  <div
                    style={{
                      overflowX:
                        "auto",
                    }}
                  >

                    <table
                      style={{
                        width: "100%",
                        borderCollapse:
                          "collapse",
                        marginTop:
                          "20px",
                      }}
                    >

                      <thead>

                        <tr>

                          <th
                            style={{
                              textAlign:
                                "left",
                              padding:
                                "12px",
                            }}
                          >
                            Student
                          </th>

                          <th
                            style={{
                              textAlign:
                                "left",
                              padding:
                                "12px",
                            }}
                          >
                            Section
                          </th>

                          <th
                            style={{
                              textAlign:
                                "center",
                              padding:
                                "12px",
                            }}
                          >
                            Present
                          </th>

                          <th
                            style={{
                              textAlign:
                                "center",
                              padding:
                                "12px",
                            }}
                          >
                            Classes
                          </th>

                          <th
                            style={{
                              textAlign:
                                "right",
                              padding:
                                "12px",
                            }}
                          >
                            Attendance
                          </th>

                        </tr>

                      </thead>

                      <tbody>

                        {studentReports.map(
                          (student) => (
                            <tr
                              key={
                                student.id
                              }
                            >

                              <td
                                style={{
                                  padding:
                                    "12px",
                                }}
                              >
                                <strong>
                                  {
                                    student.name
                                  }
                                </strong>

                                <div
                                  style={{
                                    fontSize:
                                      "13px",
                                    opacity:
                                      0.7,
                                    marginTop:
                                      "3px",
                                  }}
                                >
                                  {
                                    student.email
                                  }
                                </div>
                              </td>

                              <td
                                style={{
                                  padding:
                                    "12px",
                                }}
                              >
                                {
                                  student.section
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    "12px",
                                  textAlign:
                                    "center",
                                }}
                              >
                                {
                                  student.present
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    "12px",
                                  textAlign:
                                    "center",
                                }}
                              >
                                {
                                  student.total
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    "12px",
                                  textAlign:
                                    "right",
                                  fontWeight:
                                    "700",
                                }}
                              >
                                {
                                  student.attendance
                                }%
                              </td>

                            </tr>
                          )
                        )}

                      </tbody>

                    </table>

                  </div>
                )}

              </section>

              {/* Low Attendance */}

              <section className="report-section">

                <div className="report-section-header">

                  <div>
                    <h2>
                      Low Attendance
                      Students
                    </h2>

                    <p>
                      Students below 75%
                      attendance.
                    </p>
                  </div>

                  <AlertTriangle
                    size={24}
                    className="warning-icon"
                  />

                </div>

                {lowAttendance.length ===
                0 ? (
                  <p>
                    🎉 No students are
                    below 75% attendance.
                  </p>
                ) : (
                  <div className="low-attendance-list">

                    {lowAttendance.map(
                      (student) => (
                        <div
                          className="low-attendance-row"
                          key={
                            student.id
                          }
                        >

                          <div>

                            <strong>
                              {
                                student.name
                              }
                            </strong>

                            <span>
                              Section{" "}
                              {
                                student.section
                              }
                            </span>

                          </div>

                          <strong className="low-attendance-value">
                            {
                              student.attendance
                            }%
                          </strong>

                        </div>
                      )
                    )}

                  </div>
                )}

              </section>

            </>
          )}

      </div>
    </div>
  );
}

export default Reports;
