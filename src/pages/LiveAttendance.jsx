
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  CheckCircle,
  BookOpen,
  CalendarDays,
  Clock,
  RefreshCw,
} from "lucide-react";

function LiveAttendance() {
  const location = useLocation();

  const {
    sessionId,
    subject,
    section,
    date,
    startTime,
    endTime,
  } = location.state || {};

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState("");

  const fetchAttendance = useCallback(async () => {
    if (!sessionId) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/attendance/session/${sessionId}`
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to fetch attendance.");
        return;
      }

      setStudents(data);
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      console.error("Live attendance error:", err);
      setError("Cannot connect to attendance server.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      fetchAttendance();
    }, 0);

    const interval = setInterval(() => {
      fetchAttendance();
    }, 3000);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchAttendance]);

  if (!sessionId) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          padding: "32px",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            maxWidth: "800px",
            margin: "0 auto",
            background: "#ffffff",
            padding: "40px",
            borderRadius: "16px",
            textAlign: "center",
            boxShadow:
              "0 4px 20px rgba(15, 23, 42, 0.08)",
          }}
        >
          <h2>No active attendance session</h2>

          <p>
            Please create an attendance session first.
          </p>

          <Link to="/teacher/create-session">
            Create Session
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "32px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        {/* Back */}
        <Link
          to="/teacher/qr"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            textDecoration: "none",
            color: "#475569",
            fontSize: "15px",
            marginBottom: "28px",
          }}
        >
          <ArrowLeft size={18} />
          Back to QR
        </Link>

        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "20px",
            marginBottom: "28px",
          }}
        >
          <div>
            <h1
              style={{
                margin: "0 0 8px",
                fontSize: "32px",
                color: "#0f172a",
                fontWeight: "700",
              }}
            >
              Live Attendance
            </h1>

            <p
              style={{
                margin: 0,
                color: "#64748b",
                fontSize: "16px",
              }}
            >
              Students who scan the QR code will appear
              here automatically.
            </p>
          </div>

          <button
            onClick={fetchAttendance}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 16px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              background: "#ffffff",
              color: "#334155",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Session Information */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "24px",
            marginBottom: "24px",
            boxShadow:
              "0 4px 20px rgba(15, 23, 42, 0.08)",
            border: "1px solid #e2e8f0",
          }}
        >
          <h2
            style={{
              margin: "0 0 20px",
              fontSize: "20px",
              color: "#0f172a",
            }}
          >
            Session Details
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <BookOpen size={20} color="#475569" />

              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "13px",
                    color: "#64748b",
                    marginBottom: "3px",
                  }}
                >
                  Subject
                </span>

                <strong
                  style={{
                    color: "#0f172a",
                  }}
                >
                  {subject}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <Users size={20} color="#475569" />

              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "13px",
                    color: "#64748b",
                    marginBottom: "3px",
                  }}
                >
                  Section
                </span>

                <strong
                  style={{
                    color: "#0f172a",
                  }}
                >
                  {section}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <CalendarDays
                size={20}
                color="#475569"
              />

              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "13px",
                    color: "#64748b",
                    marginBottom: "3px",
                  }}
                >
                  Date
                </span>

                <strong
                  style={{
                    color: "#0f172a",
                  }}
                >
                  {date}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <Clock size={20} color="#475569" />

              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "13px",
                    color: "#64748b",
                    marginBottom: "3px",
                  }}
                >
                  Timing
                </span>

                <strong
                  style={{
                    color: "#0f172a",
                  }}
                >
                  {startTime} – {endTime}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Count */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "24px",
            marginBottom: "24px",
            boxShadow:
              "0 4px 20px rgba(15, 23, 42, 0.08)",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "#dcfce7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircle
                size={26}
                color="#16a34a"
              />
            </div>

            <div>
              <h2
                style={{
                  margin: 0,
                  color: "#0f172a",
                  fontSize: "18px",
                }}
              >
                Students Present
              </h2>

              {lastUpdated && (
                <p
                  style={{
                    margin: "4px 0 0",
                    color: "#64748b",
                    fontSize: "13px",
                  }}
                >
                  Last updated{" "}
                  {lastUpdated.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              )}
            </div>
          </div>

          <strong
            style={{
              fontSize: "36px",
              color: "#16a34a",
            }}
          >
            {students.length}
          </strong>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              background: "#fee2e2",
              color: "#b91c1c",
              padding: "14px 16px",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        {/* Student List */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            boxShadow:
              "0 4px 20px rgba(15, 23, 42, 0.08)",
            border: "1px solid #e2e8f0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "22px 24px",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "20px",
                color: "#0f172a",
              }}
            >
              Attendance List
            </h2>
          </div>

          {loading ? (
            <div
              style={{
                padding: "50px 20px",
                textAlign: "center",
                color: "#64748b",
              }}
            >
              Loading attendance...
            </div>
          ) : students.length === 0 ? (
            <div
              style={{
                padding: "50px 20px",
                textAlign: "center",
              }}
            >
              <Users
                size={45}
                color="#94a3b8"
                style={{
                  marginBottom: "12px",
                }}
              />

              <h3
                style={{
                  margin: "0 0 6px",
                  color: "#334155",
                }}
              >
                No students yet
              </h3>

              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                }}
              >
                Students who scan the QR code will
                appear here.
              </p>
            </div>
          ) : (
            <div>
              {students.map((student, index) => (
                <div
                  key={student.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "18px 24px",
                    borderBottom:
                      index !== students.length - 1
                        ? "1px solid #e2e8f0"
                        : "none",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                    }}
                  >
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "50%",
                        background: "#eff6ff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#2563eb",
                        fontWeight: "700",
                      }}
                    >
                      {student.student_name
                        ?.charAt(0)
                        .toUpperCase()}
                    </div>

                    <div>
                      <strong
                        style={{
                          display: "block",
                          color: "#0f172a",
                          fontSize: "15px",
                        }}
                      >
                        {student.student_name}
                      </strong>

                      <span
                        style={{
                          color: "#64748b",
                          fontSize: "13px",
                        }}
                      >
                        {student.student_email}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      color: "#16a34a",
                      fontSize: "14px",
                      fontWeight: "600",
                    }}
                  >
                    <CheckCircle size={18} />

                    {new Date(
                      student.marked_at
                    ).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LiveAttendance;
