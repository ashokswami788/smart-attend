import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { QRCodeCanvas } from "qrcode.react";
import {
  ArrowLeft,
  BookOpen,
  Users,
  CalendarDays,
  Clock,
  Timer,
} from "lucide-react";

function TeacherQR() {
  const location = useLocation();

  const {
    sessionId,
    subject,
    section,
    date,
    startTime,
    endTime,
    qrValidity,
  } = location.state || {};

  const [timeLeft, setTimeLeft] = useState(
    Number(qrValidity || 10) * 60
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const [qrData] = useState(() => {
    if (sessionId) {
      return `SMARTATTEND|${sessionId}`;
    }

    return `SMARTATTEND|${subject}|${section}|${date}|${startTime}|${endTime}|${Date.now()}`;
  });

  if (!location.state) {
    return (
      <div className="qr-page">
        <div className="qr-card">
          <h2>No active session</h2>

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
    <div className="qr-page">

      <div className="qr-container">

        {/* Back */}
        <Link to="/teacher" className="qr-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Header */}
        <div className="qr-header">
          <h1>Attendance Session</h1>

          <p>
            Display this QR code to your students.
          </p>
        </div>

        <div className="qr-layout">

          {/* QR Card */}
          <div className="teacher-qr-card">

            <div className="qr-status">
              ● Attendance Active
            </div>

            <div className="qr-code-box">
              <QRCodeCanvas
                value={qrData}
                size={280}
                level="H"
              />
            </div>

            <h2>
              Scan to Mark Attendance
            </h2>

            <div className="qr-timer">
              <Timer size={20} />

              <span>
                {minutes}:{seconds.toString().padStart(2, "0")}
              </span>
            </div>

            <p className="qr-timer-text">
              QR attendance window remaining
            </p>

          </div>

          {/* Session Details */}
          <div className="session-details-card">

            <h2>Session Details</h2>

            {sessionId && (
              <div className="detail-item">
                <BookOpen size={20} />

                <div>
                  <span>Session ID</span>
                  <strong>{sessionId}</strong>
                </div>
              </div>
            )}

            <div className="detail-item">
              <BookOpen size={20} />

              <div>
                <span>Subject</span>
                <strong>{subject}</strong>
              </div>
            </div>

            <div className="detail-item">
              <Users size={20} />

              <div>
                <span>Class / Section</span>
                <strong>{section}</strong>
              </div>
            </div>

            <div className="detail-item">
              <CalendarDays size={20} />

              <div>
                <span>Date</span>
                <strong>{date}</strong>
              </div>
            </div>

            <div className="detail-item">
              <Clock size={20} />

              <div>
                <span>Class Timing</span>
                <strong>
                  {startTime} – {endTime}
                </strong>
              </div>
            </div>

            <div className="detail-item">
              <Timer size={20} />

              <div>
                <span>QR Validity</span>
                <strong>
                  {qrValidity} minutes
                </strong>
              </div>
            </div>

          </div>

        </div>

        {/* Attendance */}
        <Link
          to="/teacher/live-attendance"
          state={{
            sessionId,
            subject,
            section,
            date,
            startTime,
            endTime,
          }}
          className="live-attendance-card"
        >
          <div>
            <h2>Live Attendance</h2>

            <p>
              Students who scan the QR will appear here.
            </p>
          </div>

          <div className="attendance-count">
            <strong>0</strong>
            <span>Students Present</span>
          </div>
        </Link>

      </div>

    </div>
  );
}

export default TeacherQR;