import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardCheck,
  Clock,
  Users,
  Eye,
  QrCode,
} from "lucide-react";

function AttendanceSessions() {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /*
  ================================================
  LOAD SESSIONS
  ================================================
  */


  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      /*
      ================================================
      GET LOGGED-IN TEACHER

      sessionStorage is used because login is
      stored per browser tab.
      ================================================
      */

      const savedUser =
        sessionStorage.getItem("user");

      if (!savedUser) {
        setError("Please login again.");
        setLoading(false);
        return;
      }

      let user;

      try {
        user = JSON.parse(savedUser);
      } catch (error) {
        console.error(
          "Failed to read user data:",
          error
        );

        sessionStorage.removeItem("user");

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

      /*
      ================================================
      GET ALL SESSIONS
      ================================================
      */

      const sessionsResponse = await fetch(
        "http://localhost:5000/api/check-sessions"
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
      GET DETAILS FOR EACH SESSION
      ================================================
      */

      const detailedSessions =
        await Promise.all(
          teacherSessions.map(
            async (session) => {
              let sessionDetails = null;
              let attendance = [];
              let totalStudents = 0;

              /*
              --------------------------------------------
              SESSION DETAILS
              --------------------------------------------
              */

              try {
                const sessionResponse =
                  await fetch(
                    `http://localhost:5000/api/sessions/${session.id}`
                  );

                if (sessionResponse.ok) {
                  const sessionData =
                    await sessionResponse.json();

                  sessionDetails =
                    sessionData.session;
                }
              } catch (err) {
                console.error(
                  "Session details error:",
                  err
                );
              }

              /*
              --------------------------------------------
              ATTENDANCE RECORDS
              --------------------------------------------
              */

              try {
                const attendanceResponse =
                  await fetch(
                    `http://localhost:5000/api/attendance/session/${session.id}`
                  );

                if (
                  attendanceResponse.ok
                ) {
                  attendance =
                    await attendanceResponse.json();
                }
              } catch (err) {
                console.error(
                  "Attendance count error:",
                  err
                );
              }

              /*
              --------------------------------------------
              TOTAL STUDENTS IN SECTION
              --------------------------------------------
              */

              const section =
                sessionDetails?.section ||
                session.section;

              if (section) {
                try {
                  const countResponse =
                    await fetch(
                      `http://localhost:5000/api/students/count/${section}`
                    );

                  if (
                    countResponse.ok
                  ) {
                    const countData =
                      await countResponse.json();

                    totalStudents =
                      Number(
                        countData.total
                      ) || 0;
                  }
                } catch (err) {
                  console.error(
                    "Student count error:",
                    err
                  );
                }
              }

              return {
                ...session,
                ...sessionDetails,
                present:
                  attendance.length,
                total:
                  totalStudents,
              };
            }
          )
        );

      /*
      ================================================
      SORT NEWEST FIRST
      ================================================
      */

      detailedSessions.sort(
        (a, b) => {
          const dateA = new Date(
            `${a.class_date}T${a.start_time}`
          );

          const dateB = new Date(
            `${b.class_date}T${b.start_time}`
          );

          return dateB - dateA;
        }
      );

      setSessions(detailedSessions);
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load attendance sessions."
      );
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
  let isMounted = true;

  Promise.resolve().then(() => {
    if (isMounted) {
      loadSessions();
    }
  });

  return () => {
    isMounted = false;
  };
}, [loadSessions]);

  /*
  ================================================
  FORMAT DATE
  ================================================
  */

  const formatDate = (date) => {
    if (!date) return "—";

    const formattedDate = new Date(
      `${date}T00:00:00`
    );

    return formattedDate.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  /*
  ================================================
  FORMAT TIME
  ================================================
  */

  const formatTime = (time) => {
    if (!time) return "—";

    const [hours, minutes] =
      String(time).split(":");

    const date = new Date();

    date.setHours(
      Number(hours),
      Number(minutes),
      0,
      0
    );

    return date.toLocaleTimeString(
      "en-IN",
      {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }
    );
  };

  /*
  ================================================
  SESSION STATUS
  ================================================
  */

  const getSessionStatus = (session) => {
    if (
      !session.class_date ||
      !session.start_time ||
      !session.end_time
    ) {
      return "Upcoming";
    }

    const startDateTime = new Date(
      `${session.class_date}T${session.start_time}`
    );

    const endDateTime = new Date(
      `${session.class_date}T${session.end_time}`
    );

    const now = new Date();

    /*
    Class hasn't started
    */

    if (now < startDateTime) {
      return "Upcoming";
    }

    /*
    Class is currently running
    */

    if (
      now >= startDateTime &&
      now <= endDateTime
    ) {
      return "Active";
    }

    /*
    Class has ended
    */

    return "Completed";
  };

  /*
  ================================================
  STATUS CLASS
  ================================================
  */

  const getStatusClass = (status) => {
    if (status === "Completed") {
      return "present";
    }

    return "pending";
  };

  /*
  ================================================
  OPEN LIVE ATTENDANCE
  ================================================
  */

  const openLiveAttendance = (session) => {
    navigate(
      "/teacher/live-attendance",
      {
        state: {
          sessionId: session.id,
          subject:
            session.subject_name,
          section:
            session.section,
          date:
            session.class_date,
          startTime:
            session.start_time,
          endTime:
            session.end_time,
        },
      }
    );
  };

  /*
  ================================================
  OPEN QR
  ================================================
  */

  const openQR = (session) => {
    navigate(
      "/teacher/qr",
      {
        state: {
          sessionId: session.id,
          subject:
            session.subject_name,
          section:
            session.section,
          date:
            session.class_date,
          startTime:
            session.start_time,
          endTime:
            session.end_time,
          qrValidity:
            session.qr_validity,
        },
      }
    );
  };

  /*
  ================================================
  PAGE
  ================================================
  */

  return (
    <div className="sessions-page">

      <div className="sessions-container">

        {/* Back */}

        <Link
          to="/teacher"
          className="sessions-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Header */}

        <div className="sessions-header">

          <div>

            <h1>
              Attendance Sessions
            </h1>

            <p>
              View and manage attendance
              sessions created by you.
            </p>

          </div>

          <Link
            to="/teacher/create-session"
            className="create-session-link"
          >
            + Create Session
          </Link>

        </div>

        {/* Loading */}

        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "40px",
            }}
          >
            Loading sessions...
          </div>
        )}

        {/* Error */}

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

        {/* No Sessions */}

        {!loading &&
          !error &&
          sessions.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "50px 20px",
              }}
            >
              <ClipboardCheck
                size={42}
                style={{
                  marginBottom: "12px",
                }}
              />

              <h2>
                No sessions yet
              </h2>

              <p>
                Create your first attendance
                session to get started.
              </p>
            </div>
          )}

        {/* Sessions List */}

        <div className="sessions-list">

          {sessions.map((session) => {

            const status =
              getSessionStatus(session);

            const attendancePercentage =
              session.total > 0
                ? Math.round(
                    (session.present /
                      session.total) *
                      100
                  )
                : 0;

            return (
              <div
                className="session-card"
                key={session.id}
              >

                {/* Top */}

                <div className="session-card-top">

                  <div className="session-icon">

                    <ClipboardCheck
                      size={24}
                    />

                  </div>

                  <div className="session-title">

                    <h2>
                      {session.subject_name ||
                        "Unknown Subject"}
                    </h2>

                    <span>
                      Section{" "}
                      {session.section}
                    </span>

                  </div>

                  <span
                    className={`status ${getStatusClass(
                      status
                    )}`}
                  >
                    {status}
                  </span>

                </div>

                {/* Details */}

                <div className="session-card-details">

                  <div>

                    <Clock size={17} />

                    <span>
                      {formatDate(
                        session.class_date
                      )}
                    </span>

                  </div>

                  <div>

                    <Clock size={17} />

                    <span>
                      {formatTime(
                        session.start_time
                      )}{" "}
                      –{" "}
                      {formatTime(
                        session.end_time
                      )}
                    </span>

                  </div>

                  <div>

                    <Users size={17} />

                    <span>
                      {session.present} /{" "}
                      {session.total} Present
                    </span>

                  </div>

                </div>

                {/* Bottom */}

                <div className="session-card-bottom">

                  <div className="attendance-progress">

                    <div className="progress-bar">

                      <div
                        className="progress-fill"
                        style={{
                          width: `${attendancePercentage}%`,
                        }}
                      ></div>

                    </div>

                    <span>
                      {attendancePercentage}%
                      Attendance
                    </span>

                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                    }}
                  >

                    <button
                      className="view-session-btn"
                      onClick={() =>
                        openQR(session)
                      }
                    >
                      <QrCode size={17} />
                      View QR
                    </button>

                    <button
                      className="view-session-btn"
                      onClick={() =>
                        openLiveAttendance(
                          session
                        )
                      }
                    >
                      <Eye size={17} />
                      Live Attendance
                    </button>

                  </div>

                </div>

              </div>
            );
          })}

        </div>

      </div>

    </div>
  );
}

export default AttendanceSessions;