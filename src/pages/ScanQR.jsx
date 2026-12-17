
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
import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import API_BASE_URL from "../api";

function ScanQR() {
  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);

  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [qrToken, setQrToken] = useState("");
  const [error, setError] = useState("");
  const [markingAttendance, setMarkingAttendance] = useState(false);
  const [scanning, setScanning] = useState(false);

  const formatClassDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return dateValue;

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  const decodeQrToken = (token) => {
    try {
      const parts = token.split(".");

      if (parts.length !== 3) return null;

      const base64Payload = parts[1]
        .replace(/-/g, "+")
        .replace(/_/g, "/");

      const paddedPayload =
        base64Payload +
        "=".repeat((4 - (base64Payload.length % 4)) % 4);

      const payload = JSON.parse(atob(paddedPayload));

      if (
        payload.type !== "smartattend_attendance_qr" ||
        !Number.isInteger(Number(payload.sessionId)) ||
        Number(payload.sessionId) <= 0
      ) {
        return null;
      }

      return payload;
    } catch {
      return null;
    }
  };

  // Get student's current GPS location.

const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(
        new Error("Geolocation is not supported by this browser.")
      );
      return;
    }

    let watchId = null;
    let timerId = null;
    let bestLocation = null;
    let completed = false;

    const cleanup = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }

      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };

    const finish = (callback, value) => {
      if (completed) return;

      completed = true;
      cleanup();
      callback(value);
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        // Keep the most accurate reading.
        if (
          !bestLocation ||
          location.accuracy < bestLocation.accuracy
        ) {
          bestLocation = location;
        }

        console.log("GPS reading:", location);

        // Accept a high-quality reading immediately.
        if (location.accuracy <= 15) {
          finish(resolve, location);
        }
      },
      (error) => {
        let message = "Unable to retrieve your location.";

        if (error.code === 1) {
          message =
            "Location permission denied. Please allow location access.";
        } else if (error.code === 2) {
          message =
            "Location unavailable. Please check your GPS settings.";
        } else if (error.code === 3) {
          message =
            "Location request timed out. Please try again.";
        }

        finish(reject, new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 25000,
        maximumAge: 0,
      }
    );

    // Collect readings for up to 20 seconds.
    timerId = setTimeout(() => {
      if (bestLocation && bestLocation.accuracy <= 20) {
        finish(resolve, bestLocation);
      } else {
        finish(
          reject,
          new Error(
            `GPS accuracy is insufficient. Best reading: ${
              bestLocation
                ? Math.round(bestLocation.accuracy)
                : "unavailable"
            } metres. Please move to an open area and retry.`
          )
        );
      }
    }, 20000);
  });
};


  const stopScanner = async () => {
    const scanner = scannerRef.current;

    if (!scanner) return;

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (err) {
      console.warn("Scanner stop error:", err);
    }

    try {
      scanner.clear();
    } catch {
      // Scanner may already be cleared.
    }

    if (scannerRef.current === scanner) {
      scannerRef.current = null;
    }

    if (mountedRef.current) {
      setScanning(false);
    }
  };

  const startScanner = async () => {
    if (startingRef.current || processingRef.current) return;

    startingRef.current = true;
    setError("");
    setAttendanceMarked(false);
    setSessionData(null);
    setQrToken("");

    try {
      await stopScanner();

      const scanner = new Html5Qrcode("qr-reader", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        verbose: false,
      });

      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const size = Math.floor(
              Math.min(viewfinderWidth, viewfinderHeight) * 0.85
            );

            return {
              width: size,
              height: size,
            };
          },
          aspectRatio: 1.0,
          disableFlip: false,
        },

        // QR successfully decoded
        async (decodedText) => {
          const cleanText = decodedText.trim();

          console.log("QR decoder detected a code:", {
            length: cleanText.length,
            isSmartAttend: cleanText.startsWith("SMARTATTEND|"),
          });

          // Ignore further QR detections while processing.
          if (processingRef.current) return;

          // Check QR prefix.
          if (!cleanText.startsWith("SMARTATTEND|")) {
            if (mountedRef.current) {
              setError(
                "QR detected, but this is not a SmartAttend QR."
              );
            }
            return;
          }

          const scannedToken = cleanText
            .slice("SMARTATTEND|".length)
            .trim();

          if (!scannedToken) {
            setError("SmartAttend QR token is empty.");
            return;
          }

          const payload = decodeQrToken(scannedToken);

          if (!payload) {
            if (mountedRef.current) {
              setError(
                "Invalid QR token. Please scan the latest classroom QR."
              );
            }
            return;
          }

          processingRef.current = true;

          if (mountedRef.current) {
            setError("");
          }

          await stopScanner();

          try {
            const authToken = sessionStorage.getItem("token");

            if (!authToken) {
              throw new Error("Please login first.");
            }

            const sessionId = Number(payload.sessionId);

            const response = await fetch(
              `${API_BASE_URL}/api/sessions/${sessionId}`,
              {
                headers: {
                  Authorization: `Bearer ${authToken}`,
                },
              }
            );

            const data = await response.json();

            if (!response.ok) {
              throw new Error(
                data.message || "Attendance session not found."
              );
            }

            if (!data.session) {
              throw new Error(
                "Invalid session response from server."
              );
            }

            if (!mountedRef.current) return;

            setQrToken(scannedToken);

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
            console.error("Session fetch error:", err);

            if (mountedRef.current) {
              setError(
                err.message || "Cannot connect to attendance server."
              );
            }

            processingRef.current = false;
          }
        },

        // Normal frame decoding failures are ignored.
        () => {}
      );

      if (mountedRef.current) {
        setScanning(true);
      }
    } catch (err) {
      console.error("Scanner startup error:", err);

      if (mountedRef.current) {
        setScanning(false);

        if (
          err.name === "NotAllowedError" ||
          err.name === "PermissionDeniedError"
        ) {
          setError(
            "Camera permission denied. Please allow camera access."
          );
        } else if (
          err.name === "NotFoundError" ||
          err.name === "DevicesNotFoundError"
        ) {
          setError("No camera found on this device.");
        } else {
          setError(
            err.message || "Unable to start camera. Please try again."
          );
        }
      }
    } finally {
      startingRef.current = false;
    }
  };

  // Mark attendance after GPS verification.
  const markAttendance = async () => {
    if (markingAttendance) return;

    setError("");

    const token = sessionStorage.getItem("token");

    if (!token) {
      setError("Please login first.");
      return;
    }

    if (!sessionData || !qrToken) {
      setError("Attendance session or QR token not found.");
      return;
    }

    setMarkingAttendance(true);

    try {
      // Step 1: Get current GPS location.
      const location = await getCurrentLocation();

      // Step 2: Check GPS accuracy.
      if (location.accuracy > 50) {
        throw new Error(
          `GPS accuracy is too low (${Math.round(
            location.accuracy
          )} metres). Please try again in an open area.`
        );
      }

      // Step 3: Send attendance request with GPS coordinates.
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
            qr_token: qrToken,
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to mark attendance."
        );
      }

      if (mountedRef.current) {
        setAttendanceMarked(true);
      }
    } catch (err) {
      console.error("Attendance marking error:", err);

      if (mountedRef.current) {
        setError(
          err.message || "Cannot connect to attendance server."
        );
      }
    } finally {
      if (mountedRef.current) {
        setMarkingAttendance(false);
      }
    }
  };

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      const scanner = scannerRef.current;

      if (scanner && scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="scan-page">
      <div className="scan-card">
        <Link to="/student" className="scan-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {!sessionData ? (
          <>
            <div className="scan-icon">
              <QrCode size={42} />
            </div>

            <h1>Scan Attendance QR</h1>

            <p className="scan-description">
              Scan the QR code displayed by your teacher to mark your attendance.
            </p>

            <div id="qr-reader"></div>

            <button
              className="start-scan-btn"
              onClick={startScanner}
              disabled={scanning}
            >
              <QrCode size={20} />
              {scanning ? "Scanning..." : "Start Scanning"}
            </button>

            {error && <p className="scan-error">{error}</p>}

            <p className="scan-note">
              Make sure you are inside the classroom before scanning.
            </p>
          </>
        ) : !attendanceMarked ? (
          <div className="attendance-success">
            <div className="success-icon">
              <CheckCircle size={65} />
            </div>

            <h1>Session Found!</h1>

            <p className="success-message">
              Attendance session detected successfully.
            </p>

            <div className="attendance-details">
              <div className="attendance-detail">
                <BookOpen size={19} />
                <div>
                  <span>Subject</span>
                  <strong>{sessionData.subject}</strong>
                  <small>{sessionData.subjectCode}</small>
                </div>
              </div>

              <div className="attendance-detail">
                <Users size={19} />
                <div>
                  <span>Class / Section</span>
                  <strong>{sessionData.section}</strong>
                </div>
              </div>

              <div className="attendance-detail">
                <CalendarDays size={19} />
                <div>
                  <span>Class Date</span>
                  <strong>{formatClassDate(sessionData.date)}</strong>
                </div>
              </div>

              <div className="attendance-detail">
                <Clock size={19} />
                <div>
                  <span>Class Timing</span>
                  <strong>
                    {sessionData.startTime} – {sessionData.endTime}
                  </strong>
                </div>
              </div>

              <div className="attendance-detail">
                <QrCode size={19} />
                <div>
                  <span>Session ID</span>
                  <strong>{sessionData.sessionId}</strong>
                </div>
              </div>
            </div>

            {error && <p className="scan-error">{error}</p>}

            <button
              className="view-attendance-btn"
              onClick={markAttendance}
              disabled={markingAttendance}
              style={{
                border: "none",
                cursor: markingAttendance ? "not-allowed" : "pointer",
                opacity: markingAttendance ? 0.7 : 1,
              }}
            >
              {markingAttendance
                ? "Getting Location & Marking..."
                : "Mark Attendance"}
            </button>

            <Link to="/student" className="success-back">
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="attendance-success">
            <div className="success-icon">
              <CheckCircle size={65} />
            </div>

            <h1>Attendance Marked!</h1>

            <p className="success-message">
              You have been successfully marked present.
            </p>

            <div className="attendance-details">
              <div className="attendance-detail">
                <BookOpen size={19} />
                <div>
                  <span>Subject</span>
                  <strong>{sessionData.subject}</strong>
                  <small>{sessionData.subjectCode}</small>
                </div>
              </div>

              <div className="attendance-detail">
                <Users size={19} />
                <div>
                  <span>Class / Section</span>
                  <strong>{sessionData.section}</strong>
                </div>
              </div>

              <div className="attendance-detail">
                <CalendarDays size={19} />
                <div>
                  <span>Class Date</span>
                  <strong>{formatClassDate(sessionData.date)}</strong>
                </div>
              </div>

              <div className="attendance-detail">
                <Clock size={19} />
                <div>
                  <span>Class Timing</span>
                  <strong>
                    {sessionData.startTime} – {sessionData.endTime}
                  </strong>
                </div>
              </div>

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

            <Link
              to="/student/attendance"
              className="view-attendance-btn"
            >
              View My Attendance
            </Link>

            <Link to="/student" className="success-back">
              Back to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanQR;
