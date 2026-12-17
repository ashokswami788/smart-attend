
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  Users,
  ClipboardCheck,
  BarChart3,
  LogOut,
  CalendarDays,
  Clock,
  MapPin,
} from "lucide-react";
import API_BASE_URL from "../api";

function TeacherDashboard() {
  const navigate = useNavigate();

  /*
  ==================================================
  GET LOGGED-IN TEACHER
  ==================================================
  */

  const [user] = useState(() => {
    const savedUser = sessionStorage.getItem("user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
      console.error("Failed to read user data:", error);
      return null;
    }
  });

  const token = sessionStorage.getItem("token");

  /*
  ==================================================
  DASHBOARD DATA
  ==================================================
  */

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  /*
  ==================================================
  FETCH TEACHER DASHBOARD
  ==================================================
  */

  useEffect(() => {
  if (!user?.id || !token) {
    navigate("/login");
    return;
  }

    fetch(
      `${API_BASE_URL}/api/teacher/dashboard/${user.id}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch dashboard"
          );
        }

        return data;
      })
      .then((data) => {
        setDashboardData(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Teacher dashboard error:", error);
        setDashboardData(null);
        setLoading(false);
      });
  }, [user?.id, token, navigate]);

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
    : "PT";

  /*
  ==================================================
  LOGOUT
  ==================================================
  */

  const handleLogout = () => {
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
    navigate("/login");
  };

  /*
  ==================================================
  DATE FORMAT
  ==================================================
  */

  const formatDate = (dateString) => {
    if (!dateString) {
      return "";
    }

    const date = new Date(`${dateString}T00:00:00`);

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  /*
  ==================================================
  TIME FORMAT
  ==================================================
  */

  const formatTime = (timeString) => {
    if (!timeString) {
      return "";
    }

    const [hours, minutes] = String(timeString).split(":");
    const hour = Number(hours);

    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minutes} ${period}`;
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
              <h1>Loading dashboard...</h1>
              <p>Fetching your attendance overview.</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /*
  ==================================================
  DASHBOARD VALUES
  ==================================================
  */

  const statistics = dashboardData?.statistics || {};
  const recentSessions = dashboardData?.recent_sessions || [];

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
          <Link to="/teacher" className="sidebar-link active">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>

          <Link
            to="/teacher/create-session"
            className="sidebar-link"
          >
            <PlusCircle size={20} />
            Create Session
          </Link>

          <Link
  to="/teacher/register-classroom"
  className="sidebar-link"
>
  <MapPin size={20} />
  Register Classroom
</Link>

          <Link
            to="/teacher/sessions"
            className="sidebar-link"
          >
            <ClipboardCheck size={20} />
            Attendance Sessions
          </Link>

          <Link
            to="/teacher/students"
            className="sidebar-link"
          >
            <Users size={20} />
            Students
          </Link>

          <Link
            to="/teacher/reports"
            className="sidebar-link"
          >
            <BarChart3 size={20} />
            Reports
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

      {/* Main */}

      <main className="dashboard-main">
        {/* Header */}

        <header className="dashboard-header">
          <div>
            <h1>
              Welcome back,{" "}
              {dashboardData?.teacher?.name ||
                user?.name ||
                "Professor"}{" "}
              👋
            </h1>

            <p>
              Here's your attendance overview for today.
            </p>
          </div>

          {/* Dynamic Avatar */}

          <div className="student-avatar">
            {initials}
          </div>
        </header>

        {/* Statistics */}

        <section className="stats-grid">
          {/* Total Students */}

          <div className="stat-card">
            <div className="stat-icon green">
              <Users size={24} />
            </div>

            <div>
              <p>Total Students</p>
              <h2>{statistics.total_students ?? 0}</h2>
            </div>
          </div>

          {/* Today's Sessions */}

          <div className="stat-card">
            <div className="stat-icon yellow">
              <CalendarDays size={24} />
            </div>

            <div>
              <p>Today's Sessions</p>
              <h2>{statistics.today_sessions ?? 0}</h2>
            </div>
          </div>

          {/* Today's Attendance */}

          <div className="stat-card">
            <div className="stat-icon green">
              <ClipboardCheck size={24} />
            </div>

            <div>
              <p>Today's Attendance</p>
              <h2>{statistics.today_attendance ?? 0}%</h2>
            </div>
          </div>
        </section>

        {/* Quick Action */}

        <section className="quick-action">
          <div>
            <h2>Start a new attendance session</h2>
            <p>
              Create a session and generate a QR code for your students.
            </p>
          </div>

          <Link
            to="/teacher/create-session"
            className="scan-btn"
          >
            <PlusCircle size={20} />
            Create Session
          </Link>
        </section>

        {/* Recent Sessions */}

        <section className="dashboard-section teacher-sessions">
          <div className="section-header">
            <h2>Recent Sessions</h2>
            <span>Latest 5</span>
          </div>

          {recentSessions.length === 0 ? (
            <div className="class-card">
              <div>
                <h3>No sessions yet</h3>
                <p>
                  Create your first attendance session to see it here.
                </p>
              </div>
            </div>
          ) : (
            recentSessions.map((session) => (
              <div
                className="class-card"
                key={session.session_id}
              >
                <div className="session-info">
                  <h3>{session.subject_name || "Class"}</h3>

                  <p>
                    <Clock size={14} />
                    {formatTime(session.start_time)}
                    {" • "}
                    {formatDate(session.class_date)}
                  </p>
                </div>

                <div className="session-stats">
                  <strong>
                    {session.present_count} / {session.total_students}
                  </strong>

                  <span>Students Present</span>
                </div>

                <span
                  className={`status ${
                    session.status === "Completed"
                      ? "present"
                      : "pending"
                  }`}
                >
                  {session.status}
                </span>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default TeacherDashboard;
