
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  QrCode,
  CalendarCheck,
  User,
  LogOut,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

function StudentDashboard() {
  const navigate = useNavigate();

  // Get logged-in user from this browser tab's session
  const [user] = useState(() => {
    const savedUser = sessionStorage.getItem("user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
      console.error(
        "Failed to read user data:",
        error
      );
      return null;
    }
  });

  const [attendanceData, setAttendanceData] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  /*
  ==================================================
  FETCH ATTENDANCE DATA
  ==================================================
  */

  useEffect(() => {
    if (!user?.id) {
      const timeout = setTimeout(() => {
        setLoading(false);
      }, 0);

      return () => clearTimeout(timeout);
    }

    fetch(
      `http://localhost:5000/api/attendance/student/${user.id}/details`
    )
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message ||
              "Failed to fetch attendance data"
          );
        }

        return data;
      })
      .then((data) => {
        /*
        Backend may return either:

        1. Direct array:
        [
          {
            session_id: 12,
            ...
          }
        ]

        OR

        2. Object:
        {
          attendance: [...]
        }

        OR:
        {
          records: [...]
        }

        OR:
        {
          details: [...]
        }
        */

        const records = Array.isArray(data)
          ? data
          : data.attendance ||
            data.records ||
            data.details ||
            [];

        console.log(
          "Student dashboard attendance data:",
          records
        );

        setAttendanceData(records);
        setLoading(false);
      })
      .catch((error) => {
        console.error(
          "Dashboard attendance error:",
          error
        );

        setAttendanceData([]);
        setLoading(false);
      });
  }, [user?.id]);

  /*
  ==================================================
  INITIALS
  ==================================================
  */

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((word) => word[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "ST";

  /*
  ==================================================
  LOGOUT
  ==================================================
  */

  const handleLogout = () => {
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  /*
  ==================================================
  DATE HELPERS
  ==================================================
  */

  const getTodayString = () => {
    const today = new Date();

    const year =
      today.getFullYear();

    const month = String(
      today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) {
      return "";
    }

    const date = new Date(
      `${String(dateString).slice(
        0,
        10
      )}T00:00:00`
    );

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  /*
  ==================================================
  TIME HELPERS
  ==================================================
  */

  const formatTime = (timeString) => {
    if (!timeString) {
      return "";
    }

    const [hours, minutes] =
      String(timeString).split(":");

    const hour = Number(hours);

    const period =
      hour >= 12 ? "PM" : "AM";

    const displayHour =
      hour % 12 || 12;

    return `${displayHour}:${minutes} ${period}`;
  };

  const getDateTime = (
    dateString,
    timeString
  ) => {
    return new Date(
      `${String(dateString).slice(
        0,
        10
      )}T${timeString}`
    );
  };

  /*
  ==================================================
  CURRENT DATE/TIME
  ==================================================
  */

  const now = new Date();

  const todayString =
    getTodayString();

  /*
  ==================================================
  ATTENDANCE STATISTICS
  ==================================================
  */

  const completedClasses =
    attendanceData.filter((record) => {
      if (
        !record.class_date ||
        !record.end_time
      ) {
        return false;
      }

      const classEnd =
        getDateTime(
          record.class_date,
          record.end_time
        );

      return classEnd <= now;
    });

  const presentCount =
    completedClasses.filter(
      (record) =>
        record.status === "Present"
    ).length;

  const absentCount =
    completedClasses.filter(
      (record) =>
        record.status === "Absent"
    ).length;

  const totalCompleted =
    presentCount + absentCount;

  const attendancePercentage =
    totalCompleted > 0
      ? Math.round(
          (presentCount /
            totalCompleted) *
            100
        )
      : 0;

  /*
  ==================================================
  TODAY'S CLASSES
  ==================================================
  */

  const todayClasses =
    attendanceData
      .filter((record) => {
        if (!record.class_date) {
          return false;
        }

        const recordDate =
          String(
            record.class_date
          ).slice(0, 10);

        return (
          recordDate ===
          todayString
        );
      })
      .sort((a, b) => {
        return String(
          a.start_time
        ).localeCompare(
          String(b.start_time)
        );
      });

  /*
  ==================================================
  CLASS STATUS
  ==================================================
  */

  const getClassStatus = (record) => {
    /*
    If attendance is already marked,
    show Present.
    */

    if (
      record.status === "Present"
    ) {
      return "present";
    }

    const classStart =
      getDateTime(
        record.class_date,
        record.start_time
      );

    const classEnd =
      getDateTime(
        record.class_date,
        record.end_time
      );

    /*
    Class hasn't started yet
    */

    if (now < classStart) {
      return "pending";
    }

    /*
    Class is currently running
    */

    if (
      now >= classStart &&
      now <= classEnd
    ) {
      return "pending";
    }

    /*
    Class has ended without attendance
    */

    return "absent";
  };

  /*
  ==================================================
  STATUS TEXT
  ==================================================
  */

  const getStatusText = (record) => {
    const status =
      getClassStatus(record);

    if (
      status === "present"
    ) {
      return "Present";
    }

    if (
      status === "absent"
    ) {
      return "Absent";
    }

    return "Pending";
  };

  /*
  ==================================================
  LOADING
  ==================================================
  */

  if (loading) {
    return (
      <div className="dashboard">

        <aside className="sidebar">

          <div className="sidebar-logo">
            Smart<span>Attend</span>
          </div>

        </aside>

        <main className="dashboard-main">

          <div className="dashboard-header">

            <div>

              <h1>
                Loading dashboard...
              </h1>

              <p>
                Fetching your attendance data.
              </p>

            </div>

          </div>

        </main>

      </div>
    );
  }

  /*
  ==================================================
  PAGE
  ==================================================
  */

  return (
    <div className="dashboard">

      {/* Sidebar */}

      <aside className="sidebar">

        <div className="sidebar-logo">
          Smart<span>Attend</span>
        </div>

        <nav>

          <Link
            to="/student"
            className="sidebar-link active"
          >
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link
            to="/student/scan"
            className="sidebar-link"
          >
            <QrCode size={20} />
            Scan QR
          </Link>

          <Link
            to="/student/attendance"
            className="sidebar-link"
          >
            <CalendarCheck size={20} />
            My Attendance
          </Link>

          <Link
            to="/student/profile"
            className="sidebar-link"
          >
            <User size={20} />
            Profile
          </Link>

        </nav>

        {/* Logout */}

        <button
          onClick={handleLogout}
          className="sidebar-link logout"
          style={{
            border: "none",
            background: "none",
            width: "100%",
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          <LogOut size={20} />
          Logout
        </button>

      </aside>

      {/* Main Content */}

      <main className="dashboard-main">

        {/* Header */}

        <header className="dashboard-header">

          <div>

            <h1>
              Welcome back,{" "}
              {user?.name || "Student"} 👋
            </h1>

            <p>
              Here's your attendance overview.
            </p>

          </div>

          {/* Dynamic Avatar */}

          <div className="student-avatar">
            {initials}
          </div>

        </header>

        {/* Statistics */}

        <section className="stats-grid">

          {/* Present */}

          <div className="stat-card">

            <div className="stat-icon green">
              <CheckCircle size={24} />
            </div>

            <div>

              <p>Present</p>

              <h2>
                {presentCount}
              </h2>

            </div>

          </div>

          {/* Absent */}

          <div className="stat-card">

            <div className="stat-icon red">
              <XCircle size={24} />
            </div>

            <div>

              <p>Absent</p>

              <h2>
                {absentCount}
              </h2>

            </div>

          </div>

          {/* Attendance */}

          <div className="stat-card">

            <div className="stat-icon yellow">
              <Clock size={24} />
            </div>

            <div>

              <p>Attendance</p>

              <h2>
                {attendancePercentage}%
              </h2>

            </div>

          </div>

        </section>

        {/* Today's Classes */}

        <section className="dashboard-section">

          <div className="section-header">

            <h2>
              Today's Classes
            </h2>

            <span>
              {formatDate(
                todayString
              )}
            </span>

          </div>

          {todayClasses.length === 0 ? (

            <div className="class-card">

              <div>

                <h3>
                  No classes today
                </h3>

                <p>
                  No attendance sessions
                  have been scheduled
                  for your section.
                </p>

              </div>

            </div>

          ) : (

            todayClasses.map(
              (record) => {

                const status =
                  getClassStatus(
                    record
                  );

                return (
                  <div
                    className="class-card"
                    key={
                      record.session_id ||
                      record.id
                    }
                  >

                    <div>

                      <h3>
                        {record.subject_name ||
                          record.subject ||
                          "Class"}
                      </h3>

                      <p>
                        {formatTime(
                          record.start_time
                        )}{" "}
                        –{" "}
                        {formatTime(
                          record.end_time
                        )}
                      </p>

                    </div>

                    <span
                      className={`status ${status}`}
                    >
                      {getStatusText(
                        record
                      )}
                    </span>

                  </div>
                );
              }
            )

          )}

        </section>

        {/* Quick Action */}

        <section className="quick-action">

          <div>

            <h2>
              Mark your attendance
            </h2>

            <p>
              Scan the QR code displayed
              by your teacher.
            </p>

          </div>

          <Link
            to="/student/scan"
            className="scan-btn"
          >
            <QrCode size={20} />
            Scan QR
          </Link>

        </section>

      </main>

    </div>
  );
}

export default StudentDashboard;
