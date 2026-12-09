
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  CalendarCheck,
} from "lucide-react";

function MyAttendance() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAttendance = async () => {
      const user = JSON.parse(sessionStorage.getItem("user"));

      if (!user) {
        setError("Please login first.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `http://localhost:5000/api/attendance/student/${user.id}/details`
        );

        const data = await response.json();

        if (!response.ok) {
          setError(
            data.message || "Failed to fetch attendance."
          );
          setLoading(false);
          return;
        }

        setAttendance(data);
      } catch (err) {
        console.error("Attendance fetch error:", err);

        setError(
          "Cannot connect to attendance server."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

  /*
  ==================================================
  OVERALL ATTENDANCE
  ==================================================
  */

  const totalClasses = attendance.length;

  const totalPresent = attendance.filter(
    (record) => record.status === "Present"
  ).length;

  const overallPercentage =
    totalClasses > 0
      ? Math.round((totalPresent / totalClasses) * 100)
      : 0;

  /*
  ==================================================
  SUBJECT-WISE ATTENDANCE
  ==================================================
  */

  const subjectMap = {};

  attendance.forEach((record) => {
    const subjectCode = record.subject_code;

    if (!subjectMap[subjectCode]) {
      subjectMap[subjectCode] = {
        name: record.subject_name,
        code: record.subject_code,
        present: 0,
        absent: 0,
      };
    }

    if (record.status === "Present") {
      subjectMap[subjectCode].present++;
    } else {
      subjectMap[subjectCode].absent++;
    }
  });

  const subjects = Object.values(subjectMap);

  /*
  ==================================================
  DATE FORMAT
  ==================================================
  */

  const formatDate = (dateString) => {
    if (!dateString) {
      return "";
    }

    const [year, month, day] =
      dateString.split("-");

    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );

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

    const [hours, minutes] =
      timeString.split(":");

    const date = new Date();

    date.setHours(
      Number(hours),
      Number(minutes),
      0,
      0
    );

    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="attendance-page">

      <div className="attendance-container">

        {/* Header */}
        <div className="attendance-header">

          <Link
            to="/student"
            className="attendance-back"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <h1>My Attendance</h1>

          <p>
            View your attendance record and
            subject-wise performance.
          </p>

        </div>

        {/* Loading */}
        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "40px",
              color: "#64748b",
            }}
          >
            Loading attendance...
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div
            style={{
              background: "#fee2e2",
              color: "#b91c1c",
              padding: "15px",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            {error}
          </div>
        )}

        {!loading && !error && (
          <>

            {/* Overall Attendance */}
            <div className="overall-card">

              <div>

                <p>Overall Attendance</p>

                <h2>
                  {overallPercentage}%
                </h2>

                <span>
                  {totalPresent} classes attended
                  out of {totalClasses}
                </span>

              </div>

              <div className="attendance-circle">

                <span>
                  {overallPercentage}%
                </span>

              </div>

            </div>

            {/* Subject Attendance */}
            <section className="attendance-section">

              <div className="section-title">

                <h2>
                  Subject-wise Attendance
                </h2>

              </div>

              {subjects.length === 0 ? (

                <div
                  style={{
                    padding: "30px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  No attendance records found.
                </div>

              ) : (

                <div className="attendance-table">

                  <div className="table-header">

                    <span>Subject</span>

                    <span>Present</span>

                    <span>Absent</span>

                    <span>Attendance</span>

                  </div>

                  {subjects.map((subject) => {

                    const total =
                      subject.present +
                      subject.absent;

                    const percentage =
                      total > 0
                        ? Math.round(
                            (subject.present /
                              total) *
                              100
                          )
                        : 0;

                    return (
                      <div
                        className="table-row"
                        key={subject.code}
                      >

                        <span>
                          {subject.name}
                        </span>

                        <span className="present-text">
                          {subject.present}
                        </span>

                        <span className="absent-text">
                          {subject.absent}
                        </span>

                        <span
                          className={
                            percentage >= 75
                              ? "attendance-good"
                              : "attendance-warning"
                          }
                        >
                          {percentage}%
                        </span>

                      </div>
                    );
                  })}

                </div>

              )}

            </section>

            {/* Recent Attendance */}
            <section className="attendance-section">

              <div className="section-title">

                <h2>
                  Recent Attendance
                </h2>

              </div>

              {attendance.length === 0 ? (

                <div
                  style={{
                    padding: "30px",
                    textAlign: "center",
                    color: "#64748b",
                  }}
                >
                  No attendance records found.
                </div>

              ) : (

                <div className="recent-list">

                  {attendance
                    .slice(0, 5)
                    .map((record) => {

                      const isPresent =
                        record.status ===
                        "Present";

                      return (
                        <div
                          className="recent-item"
                          key={record.session_id}
                        >

                          <div
                            className={
                              isPresent
                                ? "recent-icon present-icon"
                                : "recent-icon absent-icon"
                            }
                          >

                            {isPresent ? (
                              <CheckCircle
                                size={22}
                              />
                            ) : (
                              <XCircle
                                size={22}
                              />
                            )}

                          </div>

                          <div>

                            <h3>
                              {record.subject_name}
                            </h3>

                            <p>
                              {formatDate(
                                record.class_date
                              )}

                              {" • "}

                              {formatTime(
                                record.start_time
                              )}
                            </p>

                          </div>

                          <span
                            className={
                              isPresent
                                ? "recent-status present-status"
                                : "recent-status absent-status"
                            }
                          >
                            {record.status}
                          </span>

                        </div>
                      );
                    })}

                </div>

              )}

            </section>

            {/* Attendance Reminder */}
            <div className="attendance-warning-box">

              <CalendarCheck size={24} />

              <div>

                <h3>
                  Attendance Reminder
                </h3>

                {overallPercentage < 75 ? (

                  <p>
                    Your overall attendance is
                    currently below 75%. Try to
                    attend upcoming classes
                    regularly.
                  </p>

                ) : (

                  <p>
                    Your overall attendance is
                    currently above 75%. Keep
                    attending classes regularly.
                  </p>

                )}

              </div>

            </div>

          </>
        )}

      </div>

    </div>
  );
}

export default MyAttendance;
