
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Users,
  CalendarDays,
  Clock,
  Timer,
  Play,
  MapPin,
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

  const [classrooms, setClassrooms] = useState([]);
  const [classroomId, setClassroomId] = useState("");
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [classroomError, setClassroomError] = useState("");

  const [loading, setLoading] = useState(false);

 

  // Fetch classrooms registered by the logged-in teacher.
  useEffect(() => {
    const fetchClassrooms = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        alert("Please login first.");
        navigate("/login");
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/classrooms`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load classrooms."
          );
        }

        const classroomList = Array.isArray(data)
  ? data
  : Array.isArray(data.classrooms)
    ? data.classrooms
    : [];

        setClassrooms(classroomList);

        if (classroomList.length === 0) {
          setClassroomError(
            "No classrooms registered. Please register a classroom before creating an attendance session."
          );
        }
      } catch (error) {
        console.error("Classroom fetch error:", error);

        setClassroomError(
          error.message || "Unable to load classrooms."
        );
      } finally {
        setLoadingClassrooms(false);
      }
    };

    fetchClassrooms();
  }, [navigate]);




  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate QR validity.
    const validityMinutes = Number(qrValidity);

    if (
      !Number.isInteger(validityMinutes) ||
      validityMinutes < 1
    ) {
      alert(
        "Please enter a valid QR validity of at least 1 minute."
      );
      return;
    }

    // Validate classroom selection.
    if (!classroomId) {
      alert("Please select a classroom.");
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      alert("Please login first.");
      navigate("/login");
      return;
    }

    // Prepare attendance session data.
    const sessionData = {
      subject_id: subject,
      section: section,
      class_date: date,
      start_time: startTime,
      end_time: endTime,
      qr_validity: validityMinutes,
      classroom_id: Number(classroomId),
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
        throw new Error(
          data.message || "Failed to create session."
        );
      }

      navigate("/teacher/qr", {
        state: {
          sessionId: data.sessionId,
          subject: subject,
          section: section,
          date: date,
          startTime: startTime,
          endTime: endTime,
          qrValidity: validityMinutes,
        },
      });
    } catch (error) {
      console.error("Session creation error:", error);

      alert(
        error.message || "Cannot connect to backend."
      );
    } finally {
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
                onChange={(e) => setSubject(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  background: "#ffffff",
                  color: "#334155",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Select Subject</option>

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
                onChange={(e) => setSection(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            {/* Classroom Selection */}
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
                <MapPin size={18} />
                Select Classroom
              </label>

              <select
                value={classroomId}
                onChange={(e) => setClassroomId(e.target.value)}
                required
                disabled={
                  loadingClassrooms || classrooms.length === 0
                }
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  background: "#ffffff",
                  color: "#334155",
                  boxSizing: "border-box",
                  opacity: loadingClassrooms ? 0.7 : 1,
                }}
              >
                <option value="">
                  {loadingClassrooms
                    ? "Loading classrooms..."
                    : "Select Classroom"}
                </option>

                {classrooms.map((classroom) => (
                  <option
                    key={classroom.id}
                    value={classroom.id}
                  >
                    {classroom.classroom_name} (
                    {classroom.allowed_radius}m radius)
                  </option>
                ))}
              </select>

              {classroomError && (
                <p
                  style={{
                    margin: "8px 0 0",
                    color: "#dc2626",
                    fontSize: "13px",
                  }}
                >
                  {classroomError}
                </p>
              )}

              {!classroomError && classroomId && (
                <p
                  style={{
                    margin: "8px 0 0",
                    color: "#64748b",
                    fontSize: "13px",
                  }}
                >
                  Attendance will be restricted to the selected
                  classroom's registered GPS radius.
                </p>
              )}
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
                onChange={(e) => setDate(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border: "1px solid #cbd5e1",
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
                gridTemplateColumns: "1fr 1fr",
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
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "13px 14px",
                    border: "1px solid #cbd5e1",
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
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "13px 14px",
                    border: "1px solid #cbd5e1",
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
                QR Code Validity (Minutes)
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={qrValidity}
                onChange={(e) => setQrValidity(e.target.value)}
                required
                placeholder="Enter validity in minutes"
                style={{
                  width: "100%",
                  padding: "13px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  fontSize: "15px",
                  boxSizing: "border-box",
                  color: "#334155",
                }}
              />

              <p
                style={{
                  margin: "8px 0 0",
                  color: "#64748b",
                  fontSize: "13px",
                }}
              >
                Enter how many minutes the QR code should remain valid.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={
                loading ||
                loadingClassrooms ||
                classrooms.length === 0
              }
              style={{
                width: "100%",
                padding: "14px",
                border: "none",
                borderRadius: "9px",
                background:
                  loading ||
                  loadingClassrooms ||
                  classrooms.length === 0
                    ? "#94a3b8"
                    : "#2563eb",
                color: "#ffffff",
                fontSize: "16px",
                fontWeight: "600",
                cursor:
                  loading ||
                  loadingClassrooms ||
                  classrooms.length === 0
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
                : loadingClassrooms
                  ? "Loading Classrooms..."
                  : classrooms.length === 0
                    ? "Register a Classroom First"
                    : "Start Attendance Session"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CreateSession;
