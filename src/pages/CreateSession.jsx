
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Users,
  CalendarDays,
  Clock,
  Timer,
  Play,
} from "lucide-react";
import API_BASE_URL from "../api";

function CreateSession() {
  const navigate = useNavigate();

  const [subject, setSubject] = useState("");
  const [section, setSection] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [qrValidity, setQrValidity] = useState("10");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const user = JSON.parse(
      sessionStorage.getItem("user")
    );

    const token = sessionStorage.getItem("token");

    if (!user || !token) {
      alert("Please login first.");
      navigate("/login");
      return;
    }

    const sessionData = {
      teacher_id: user.id,
      subject_id: subject,
      section: section,
      class_date: date,
      start_time: startTime,
      end_time: endTime,
      qr_validity: qrValidity,
    };

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/sessions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(sessionData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(
          data.message ||
            "Failed to create session."
        );

        setLoading(false);
        return;
      }

      navigate("/teacher/qr", {
        state: {
          sessionId: data.sessionId,
          subject: subject,
          section: section,
          date: date,
          startTime: startTime,
          endTime: endTime,
          qrValidity: qrValidity,
        },
      });
    } catch (error) {
      console.error(
        "Session creation error:",
        error
      );

      alert("Cannot connect to backend.");
      setLoading(false);
    }
  };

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
          maxWidth: "900px",
          margin: "0 auto",
        }}
      >

        {/* Back */}
        <Link
          to="/teacher"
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
          Back to Dashboard
        </Link>

        {/* Header */}
        <div style={{ marginBottom: "28px" }}>
          <h1
            style={{
              margin: "0 0 8px",
              fontSize: "32px",
              color: "#0f172a",
              fontWeight: "700",
            }}
          >
            Create Attendance Session
          </h1>

          <p
            style={{
              margin: 0,
              color: "#64748b",
              fontSize: "16px",
            }}
          >
            Set up your class and start a new attendance session.
          </p>
        </div>

        {/* Main Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "32px",
            boxShadow:
              "0 4px 20px rgba(15, 23, 42, 0.08)",
            border: "1px solid #e2e8f0",
          }}
        >
          <form onSubmit={handleSubmit}>

            {/* Subject */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: "600",
                  color: "#334155",
                  marginBottom: "9px",
                }}
              >
                <BookOpen size={18} />
                Subject
              </label>

              <select
                value={subject}
                onChange={(e) =>
                  setSubject(e.target.value)
                }
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border:
                    "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  background: "#ffffff",
                  color: "#334155",
                  boxSizing: "border-box",
                }}
              >
                <option value="">
                  Select Subject
                </option>

                <option value="1">
                  Data Structures & Algorithms
                </option>

                <option value="2">
                  Database Management System
                </option>

                <option value="3">
                  Computer Networks
                </option>

                <option value="4">
                  Software Engineering
                </option>
              </select>
            </div>

            {/* Section */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: "600",
                  color: "#334155",
                  marginBottom: "9px",
                }}
              >
                <Users size={18} />
                Class / Section
              </label>

              <input
                type="text"
                placeholder="Example: A"
                value={section}
                onChange={(e) =>
                  setSection(e.target.value)
                }
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border:
                    "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            {/* Date */}
            <div style={{ marginBottom: "24px" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: "600",
                  color: "#334155",
                  marginBottom: "9px",
                }}
              >
                <CalendarDays size={18} />
                Class Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(e) =>
                  setDate(e.target.value)
                }
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border:
                    "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  boxSizing: "border-box",
                  color: "#334155",
                }}
              />
            </div>

            {/* Time */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "1fr 1fr",
                gap: "20px",
                marginBottom: "24px",
              }}
            >

              {/* Start Time */}
              <div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: "9px",
                  }}
                >
                  <Clock size={18} />
                  Start Time
                </label>

                <input
                  type="time"
                  value={startTime}
                  onChange={(e) =>
                    setStartTime(e.target.value)
                  }
                  required
                  style={{
                    width: "100%",
                    padding: "13px 14px",
                    border:
                      "1px solid #cbd5e1",
                    borderRadius: "9px",
                    fontSize: "15px",
                    boxSizing: "border-box",
                    color: "#334155",
                  }}
                />
              </div>

              {/* End Time */}
              <div>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: "9px",
                  }}
                >
                  <Clock size={18} />
                  End Time
                </label>

                <input
                  type="time"
                  value={endTime}
                  onChange={(e) =>
                    setEndTime(e.target.value)
                  }
                  required
                  style={{
                    width: "100%",
                    padding: "13px 14px",
                    border:
                      "1px solid #cbd5e1",
                    borderRadius: "9px",
                    fontSize: "15px",
                    boxSizing: "border-box",
                    color: "#334155",
                  }}
                />
              </div>

            </div>

            {/* QR Validity */}
            <div style={{ marginBottom: "30px" }}>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: "600",
                  color: "#334155",
                  marginBottom: "9px",
                }}
              >
                <Timer size={18} />
                QR Code Validity
              </label>

              <select
                value={qrValidity}
                onChange={(e) =>
                  setQrValidity(e.target.value)
                }
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border:
                    "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  background: "#ffffff",
                  color: "#334155",
                  boxSizing: "border-box",
                }}
              >
                <option value="5">
                  5 minutes
                </option>
                <option value="10">
                  10 minutes
                </option>
                <option value="15">
                  15 minutes
                </option>
              </select>

              <p
                style={{
                  margin: "8px 0 0",
                  color: "#64748b",
                  fontSize: "13px",
                }}
              >
                Students must scan the QR code
                within this time.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "14px",
                border: "none",
                borderRadius: "9px",
                background: loading
                  ? "#94a3b8"
                  : "#2563eb",
                color: "#ffffff",
                fontSize: "16px",
                fontWeight: "600",
                cursor: loading
                  ? "not-allowed"
                  : "pointer",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "9px",
              }}
            >
              <Play size={19} />

              {loading
                ? "Creating Session..."
                : "Start Attendance Session"}
            </button>

          </form>
        </div>

      </div>
    </div>
  );
}

export default CreateSession;
