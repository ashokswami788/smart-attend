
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
import API_BASE_URL from "../api";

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

  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [attendanceCount, setAttendanceCount] = useState(0);

  const [qrToken, setQrToken] = useState("");
  const [qrExpiresAt, setQrExpiresAt] = useState(0);
  const [serverTimeOffset, setServerTimeOffset] = useState(0);
  const [qrError, setQrError] = useState("");

  const token = sessionStorage.getItem("token");

  const makeTimestamp = (time) => {
    if (!date || !time) return NaN;

    const formattedTime =
      time.length === 5 ? `${time}:00` : time;

    return new Date(
      `${date}T${formattedTime}+05:30`
    ).getTime();
  };

  const startTimestamp = makeTimestamp(startTime);
  const endTimestamp = makeTimestamp(endTime);

  const validityMinutes = Number(qrValidity || 10);

  const scheduleValid =
    Number.isFinite(startTimestamp) &&
    Number.isFinite(endTimestamp) &&
    endTimestamp > startTimestamp &&
    Number.isFinite(validityMinutes) &&
    validityMinutes > 0;

  const validityEndTimestamp =
    startTimestamp + validityMinutes * 60 * 1000;

  const expiryTimestamp = Math.min(
    validityEndTimestamp,
    endTimestamp
  );


// Update clock every second.
useEffect(() => {
  const timer = setInterval(() => {
    setCurrentTime(Date.now());
  }, 1000);

  return () => clearInterval(timer);
}, []);

  /*
    Fetch rotating QR token.
  */

  useEffect(() => {
    if (!sessionId || !token || !scheduleValid) {
      return;
    }

    let isMounted = true;

    const fetchQrToken = async () => {
      const now = Date.now();

      if (now < startTimestamp || now >= expiryTimestamp) {
        if (isMounted) {
          setQrToken("");
          setQrExpiresAt(0);
        }
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/sessions/${sessionId}/qr-token`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          if (isMounted) {
            setQrError(
              data.message || "Failed to generate QR code."
            );
            setQrToken("");
            setQrExpiresAt(0);
          }
          return;
        }

        if (
          typeof data.qrToken !== "string" ||
          !data.qrToken.includes(".") ||
          !data.expiresAt
        ) {
          throw new Error("Invalid QR token response.");
        }

        if (isMounted) {
          setQrToken(data.qrToken);
          console.log("API token received:", data.qrToken.length);
          console.log("Session ID:", data.sessionId);
          console.log("Expiry:", data.expiresAt);
          console.log("Server time:", data.serverTime);
          setQrExpiresAt(Number(data.expiresAt));

          setServerTimeOffset(
            Number(data.serverTime) - Date.now()
          );

          setQrError("");
        }
      } catch (error) {
        console.error("QR token fetch error:", error);

        if (isMounted) {
          setQrError(
            error.message || "Unable to connect to QR service."
          );
        }
      }
    };

    fetchQrToken();

    const interval = setInterval(fetchQrToken, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [
    sessionId,
    token,
    scheduleValid,
    startTimestamp,
    expiryTimestamp,
  ]);

  /*
    Fetch attendance count.
  */

  useEffect(() => {
    if (!sessionId || !token) return;

    const fetchAttendanceCount = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/attendance/session/${sessionId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (Array.isArray(data)) {
          setAttendanceCount(data.length);
        }
      } catch (error) {
        console.error("Attendance count error:", error);
      }
    };

    fetchAttendanceCount();

    const interval = setInterval(
      fetchAttendanceCount,
      3000
    );

    return () => clearInterval(interval);
  }, [sessionId, token]);

  const beforeStart =
    scheduleValid && currentTime < startTimestamp;

  const qrActive =
    scheduleValid &&
    currentTime >= startTimestamp &&
    currentTime < expiryTimestamp;

  const serverAdjustedTime =
    currentTime + serverTimeOffset;

  const tokenActive =
    Boolean(qrToken) &&
    Boolean(qrExpiresAt) &&
    serverAdjustedTime < qrExpiresAt;

  /*
    Show QR only when a valid token exists.
  */

  const showQR = qrActive && tokenActive;

  const timeLeft = beforeStart
    ? Math.ceil((startTimestamp - currentTime) / 1000)
    : qrActive
    ? Math.ceil((expiryTimestamp - currentTime) / 1000)
    : 0;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const qrTokenTimeLeft = tokenActive
    ? Math.max(
        0,
        Math.ceil(
          (qrExpiresAt - serverAdjustedTime) / 1000
        )
      )
    : 0;

  /*
    QR debugging information.
  */

  

  if (!location.state) {
    return (
      <div className="qr-page">
        <div className="qr-card">
          <h2>No active session</h2>
          <p>Please create an attendance session first.</p>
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

        <Link to="/teacher" className="qr-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="qr-header">
          <h1>Attendance Session</h1>
          <p>Display this QR code to your students.</p>
        </div>

        <div className="qr-layout">

          <div className="teacher-qr-card">

            <div className="qr-status">
              {!scheduleValid
                ? "● Invalid session timing"
                : beforeStart
                ? "● Attendance Not Started"
                : showQR
                ? "● Attendance Active"
                : qrActive
                ? "● Generating Secure QR..."
                : "● QR Code Expired"}
            </div>

            {showQR ? (
              <>
                <div className="qr-code-box">
                  <QRCodeCanvas
                    value={`SMARTATTEND|${qrToken}`}
                    size={400}
                    level="M"
                    includeMargin={true}
                  />
                </div>

                <h2>Scan to Mark Attendance</h2>

                <p className="qr-timer-text">
                  QR refreshes in {qrTokenTimeLeft} seconds
                </p>
              </>
            ) : (
              <div className="qr-code-box">
                {beforeStart ? (
                  <>
                    <h2>Class Not Started</h2>
                    <p>
                      The QR code will appear when class starts.
                    </p>
                  </>
                ) : qrActive ? (
                  <>
                    <h2>
                      {qrError
                        ? "QR Generation Failed"
                        : "Generating Secure QR..."}
                    </h2>

                    <p>
                      {qrError ||
                        "Waiting for a secure QR token from the server."}
                    </p>
                  </>
                ) : (
                  <>
                    <h2>
                      {scheduleValid
                        ? "QR Code Expired"
                        : "Invalid Session Timing"}
                    </h2>

                    <p>
                      {scheduleValid
                        ? "The attendance window has ended."
                        : "Please check the session date and timing."}
                    </p>
                  </>
                )}
              </div>
            )}

            {qrError && qrActive && (
              <p className="qr-timer-text">
                {qrError}
              </p>
            )}

            {scheduleValid && (beforeStart || qrActive) && (
              <>
                <div className="qr-timer">
                  <Timer size={20} />
                  <span>
                    {minutes}:{seconds
                      .toString()
                      .padStart(2, "0")}
                  </span>
                </div>

                <p className="qr-timer-text">
                  {beforeStart
                    ? "Time until class starts"
                    : "QR attendance window remaining"}
                </p>
              </>
            )}

          </div>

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
                <strong>{qrValidity} minutes</strong>
              </div>
            </div>

          </div>
        </div>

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
            <strong>{attendanceCount}</strong>
            <span>Students Present</span>
          </div>
        </Link>

      </div>
    </div>
  );
}

export default TeacherQR;
