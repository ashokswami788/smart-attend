
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  QrCode,
  CheckCircle,
  Clock,
  BookOpen,
  Users,
  CalendarDays,
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import API_BASE_URL from "../api";

function ScanQR() {
  const scannerRef = useRef(null);

  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [error, setError] = useState("");
  const [markingAttendance, setMarkingAttendance] = useState(false);

  /*
    Format class date using Indian timezone
  */

  const formatClassDate = (dateValue) => {
    if (!dateValue) {
      return "";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  const startScanner = async () => {
    setError("");
    setAttendanceMarked(false);
    setSessionData(null);

    try {
      const scanner = new Html5Qrcode("qr-reader");

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
        },
        async (decodedText) => {
          console.log("QR Data:", decodedText);

          const parts = decodedText.split("|");

          /*
            Expected QR format:

            SMARTATTEND|sessionId
          */

          if (
            parts.length !== 2 ||
            parts[0] !== "SMARTATTEND"
          ) {
            setError("Invalid SmartAttend QR code.");
            return;
          }

          const sessionId = parts[1];

          if (!sessionId || isNaN(Number(sessionId))) {
            setError("Invalid attendance session.");
            return;
          }

          console.log("Session ID:", sessionId);

          /*
            Stop scanner after successful scan
          */

          try {
            await scanner.stop();
          } catch (err) {
            console.log("Scanner stop error:", err);
          }

          /*
            Get session details from backend
          */

          try {
            const token = sessionStorage.getItem("token");

            if (!token) {
              setError("Please login first.");
              return;
            }

            const response = await fetch(
              `${API_BASE_URL}/api/sessions/${sessionId}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            const data = await response.json();

            console.log("Session response:", data);

            if (!response.ok) {
              setError(
                data.message ||
                  "Attendance session not found."
              );

              return;
            }

            setSessionData({
              sessionId: data.session.id,
              subject: data.session.subject_name,
              subjectCode: data.session.subject_code,
              section: data.session.section,
              date: data.session.class_date,
              startTime: data.session.start_time,
              endTime: data.session.end_time,
              qrValidity: data.session.qr_validity,
            });
          } catch (err) {
            console.error(
              "Session fetch error:",
              err
            );

            setError(
              "Cannot connect to attendance server."
            );
          }
        },
        () => {
          // Normal scanning failures are ignored
        }
      );
    } catch (err) {
      console.error("Scanner error:", err);

      setError(
        "Unable to access the camera. Please allow camera permission."
      );
    }
  };

  /*
    Mark attendance
  */

  const markAttendance = async () => {
    setError("");

    // Get the logged-in user from this browser tab
    const savedUser = sessionStorage.getItem("user");
    const token = sessionStorage.getItem("token");

    const user = savedUser
      ? JSON.parse(savedUser)
      : null;

    if (!user || !token) {
      setError("Please login first.");
      return;
    }

    if (!sessionData) {
      setError("Attendance session not found.");
      return;
    }

    setMarkingAttendance(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/attendance`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            session_id: sessionData.sessionId,
            student_id: user.id,
          }),
        }
      );

      const data = await response.json();

      console.log("Attendance response:", data);

      if (!response.ok) {
        setError(
          data.message ||
            "Failed to mark attendance."
        );

        setMarkingAttendance(false);
        return;
      }

      setAttendanceMarked(true);
      setMarkingAttendance(false);
    } catch (err) {
      console.error(
        "Attendance marking error:",
        err
      );

      setError(
        "Cannot connect to attendance server."
      );

      setMarkingAttendance(false);
    }
  };

  /*
    Cleanup scanner when leaving page
  */

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="scan-page">
      <div className="scan-card">
        {/* Back Button */}

        <Link
          to="/student"
          className="scan-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {!sessionData ? (
          <>
            {/* Scanner Header */}

            <div className="scan-icon">
              <QrCode size={42} />
            </div>

            <h1>
              Scan Attendance QR
            </h1>

            <p className="scan-description">
              Scan the QR code displayed by your
              teacher to mark your attendance.
            </p>

            {/* QR Scanner */}

            <div id="qr-reader"></div>

            {/* Start Scanner */}

            <button
              className="start-scan-btn"
              onClick={startScanner}
            >
              <QrCode size={20} />
              Start Scanning
            </button>

            {/* Error */}

            {error && (
              <p className="scan-error">
                {error}
              </p>
            )}

            {/* Note */}

            <p className="scan-note">
              Make sure you are inside the classroom
              before scanning.
            </p>
          </>
        ) : !attendanceMarked ? (
          <div className="attendance-success">
            {/* Session Icon */}

            <div className="success-icon">
              <CheckCircle size={65} />
            </div>

            <h1>
              Session Found!
            </h1>

            <p className="success-message">
              Attendance session detected successfully.
            </p>

            {/* Session Details */}

            <div className="attendance-details">
              {/* Subject */}

              <div className="attendance-detail">
                <BookOpen size={19} />

                <div>
                  <span>Subject</span>

                  <strong>
                    {sessionData.subject}
                  </strong>

                  <small>
                    {sessionData.subjectCode}
                  </small>
                </div>
              </div>

              {/* Section */}

              <div className="attendance-detail">
                <Users size={19} />

                <div>
                  <span>Class / Section</span>

                  <strong>
                    {sessionData.section}
                  </strong>
                </div>
              </div>

              {/* Date */}

              <div className="attendance-detail">
                <CalendarDays size={19} />

                <div>
                  <span>Class Date</span>

                  <strong>
                    {formatClassDate(sessionData.date)}
                  </strong>
                </div>
              </div>

              {/* Timing */}

              <div className="attendance-detail">
                <Clock size={19} />

                <div>
                  <span>Class Timing</span>

                  <strong>
                    {sessionData.startTime} –{" "}
                    {sessionData.endTime}
                  </strong>
                </div>
              </div>

              {/* Session ID */}

              <div className="attendance-detail">
                <QrCode size={19} />

                <div>
                  <span>Session ID</span>

                  <strong>
                    {sessionData.sessionId}
                  </strong>
                </div>
              </div>
            </div>

            {/* Error */}

            {error && (
              <p className="scan-error">
                {error}
              </p>
            )}

            {/* Mark Attendance */}

            <button
              className="view-attendance-btn"
              onClick={markAttendance}
              disabled={markingAttendance}
              style={{
                border: "none",
                cursor: markingAttendance
                  ? "not-allowed"
                  : "pointer",
                opacity: markingAttendance
                  ? 0.7
                  : 1,
              }}
            >
              {markingAttendance
                ? "Marking Attendance..."
                : "Mark Attendance"}
            </button>

            {/* Dashboard */}

            <Link
              to="/student"
              className="success-back"
            >
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="attendance-success">
            {/* Success Icon */}

            <div className="success-icon">
              <CheckCircle size={65} />
            </div>

            <h1>
              Attendance Marked!
            </h1>

            <p className="success-message">
              You have been successfully marked
              present.
            </p>

            {/* Attendance Details */}

            <div className="attendance-details">
              {/* Subject */}

              <div className="attendance-detail">
                <BookOpen size={19} />

                <div>
                  <span>Subject</span>

                  <strong>
                    {sessionData.subject}
                  </strong>

                  <small>
                    {sessionData.subjectCode}
                  </small>
                </div>
              </div>

              {/* Section */}

              <div className="attendance-detail">
                <Users size={19} />

                <div>
                  <span>Class / Section</span>

                  <strong>
                    {sessionData.section}
                  </strong>
                </div>
              </div>

              {/* Date */}

              <div className="attendance-detail">
                <CalendarDays size={19} />

                <div>
                  <span>Class Date</span>

                  <strong>
                    {formatClassDate(sessionData.date)}
                  </strong>
                </div>
              </div>

              {/* Timing */}

              <div className="attendance-detail">
                <Clock size={19} />

                <div>
                  <span>Class Timing</span>

                  <strong>
                    {sessionData.startTime} –{" "}
                    {sessionData.endTime}
                  </strong>
                </div>
              </div>

              {/* Marked At */}

              <div className="attendance-detail">
                <Clock size={19} />

                <div>
                  <span>Marked At</span>

                  <strong>
                    {new Date().toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </strong>
                </div>
              </div>
            </div>

            {/* View Attendance */}

            <Link
              to="/student/attendance"
              className="view-attendance-btn"
            >
              View My Attendance
            </Link>

            {/* Dashboard */}

            <Link
              to="/student"
              className="success-back"
            >
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanQR;
