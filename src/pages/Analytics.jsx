
import { useCallback, useEffect, useState } from "react";
import API_BASE_URL from "../api";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  ReferenceLine,
  LabelList,
} from "recharts";

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch analytics from backend
  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/api/teacher/analytics`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? "Authentication failed. Please login again."
            : "Failed to fetch analytics."
        );
      }

      const data = await response.json();
      setAnalytics(data);
    } catch (err) {
      console.error("Analytics loading error:", err);
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load analytics when page opens
  useEffect(() => {
    const timeout = setTimeout(() => {
      loadAnalytics();
    }, 0);

    return () => clearTimeout(timeout);
  }, [loadAnalytics]);

  const cardStyle = {
    background: "#ffffff",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
    flex: "1",
    minWidth: "180px",
  };

  const chartStyle = {
    background: "#ffffff",
    padding: "24px",
    borderRadius: "12px",
    marginTop: "30px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
  };

  const overview = analytics?.overview;

  // Format attendance trend dates
  const attendanceTrend = (analytics?.attendanceTrend || []).map(
    (item) => ({
      ...item,
      date: new Date(`${item.date}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          day: "numeric",
          month: "short",
        }
      ),
    })
  );

  // Subject-wise attendance data
  const subjectWiseAttendance =
    analytics?.subjectWiseAttendance || [];

  // Section-wise attendance data
  const sectionWiseAttendance =
    analytics?.sectionWiseAttendance || [];

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <p style={{ color: "#dc2626" }}>{error}</p>

        <button
          onClick={loadAnalytics}
          style={{
            padding: "10px 18px",
            background: "#2563eb",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: "30px",
        background: "#f8fafc",
        minHeight: "100vh",
      }}
    >
      {/* Dashboard Heading */}
      <h1 style={{ color: "#1e293b", marginBottom: "8px" }}>
        Analytics Dashboard
      </h1>

      <p style={{ color: "#64748b", marginBottom: "30px" }}>
        Track attendance performance and class statistics.
      </p>

      {/* Overview Cards */}
      <div
        style={{
          display: "flex",
          gap: "20px",
          flexWrap: "wrap",
        }}
      >
        <div style={cardStyle}>
          <p style={{ color: "#64748b" }}>Total Sessions</p>
          <h2 style={{ color: "#1e293b" }}>
            {overview?.totalSessions ?? 0}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#64748b" }}>Overall Attendance</p>
          <h2 style={{ color: "#2563eb" }}>
            {overview?.overallAttendance ?? 0}%
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#64748b" }}>Present Entries</p>
          <h2 style={{ color: "#16a34a" }}>
            {overview?.presentEntries ?? 0}
          </h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: "#64748b" }}>Absent Entries</p>
          <h2 style={{ color: "#dc2626" }}>
            {overview?.absentEntries ?? 0}
          </h2>
        </div>
      </div>

      {/* Attendance Trend Chart */}
      <div style={chartStyle}>
        <h2 style={{ color: "#1e293b", marginBottom: "8px" }}>
          Attendance Trend
        </h2>

        <p style={{ color: "#64748b", marginBottom: "25px" }}>
          Track attendance percentage across completed classes.
          The dashed line represents the 75% target.
        </p>

        {attendanceTrend.length === 0 ? (
          <p style={{ color: "#64748b" }}>
            No completed session data available yet.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart
              data={attendanceTrend}
              margin={{
                top: 25,
                right: 25,
                left: 5,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                formatter={(value) => [
                  `${value}%`,
                  "Attendance",
                ]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              />

              <ReferenceLine
                y={75}
                stroke="#dc2626"
                strokeDasharray="6 5"
                label={{
                  value: "75% Target",
                  position: "insideTopRight",
                  fill: "#dc2626",
                  fontSize: 12,
                }}
              />

              <Line
                type="monotone"
                dataKey="attendance"
                name="Attendance"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ r: 5, fill: "#2563eb" }}
                activeDot={{ r: 7 }}
              >
                <LabelList
                  dataKey="attendance"
                  position="top"
                  formatter={(value) => `${value}%`}
                  fill="#334155"
                  fontSize={11}
                />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Subject-wise Attendance Horizontal Bar Chart */}
      <div style={chartStyle}>
        <h2 style={{ color: "#1e293b", marginBottom: "8px" }}>
          Subject-wise Attendance
        </h2>

        <p style={{ color: "#64748b", marginBottom: "25px" }}>
          Compare attendance percentages across different subjects.
          The dashed line represents the 75% target.
        </p>

        {subjectWiseAttendance.length === 0 ? (
          <p style={{ color: "#64748b" }}>
            No subject attendance data available yet.
          </p>
        ) : (
          <ResponsiveContainer
            width="100%"
            height={Math.max(300, subjectWiseAttendance.length * 65)}
          >
            <BarChart
              data={subjectWiseAttendance}
              layout="vertical"
              margin={{
                top: 20,
                right: 55,
                left: 25,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                horizontal={false}
              />

              <XAxis
                type="number"
                domain={[0, 100]}
                tick={{ fill: "#64748b", fontSize: 12 }}
                tickFormatter={(value) => `${value}%`}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />

              <YAxis
                type="category"
                dataKey="subject"
                width={120}
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                formatter={(value) => [
                  `${value}%`,
                  "Attendance",
                ]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              />

              <ReferenceLine
                x={75}
                stroke="#dc2626"
                strokeDasharray="6 5"
                label={{
                  value: "75% Target",
                  position: "insideTopRight",
                  fill: "#dc2626",
                  fontSize: 11,
                }}
              />

              <Bar
                dataKey="attendance"
                name="Attendance"
                fill="#16a34a"
                radius={[0, 6, 6, 0]}
              >
                <LabelList
                  dataKey="attendance"
                  position="right"
                  formatter={(value) => `${value}%`}
                  fill="#334155"
                  fontSize={12}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Section-wise Attendance Bar Chart */}
      <div style={chartStyle}>
        <h2 style={{ color: "#1e293b", marginBottom: "20px" }}>
          Section-wise Attendance
        </h2>

        {sectionWiseAttendance.length === 0 ? (
          <p style={{ color: "#64748b" }}>
            No section attendance data available yet.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart
              data={sectionWiseAttendance}
              margin={{
                top: 25,
                right: 25,
                left: 5,
                bottom: 10,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="section"
                tick={{ fill: "#64748b", fontSize: 12 }}
              />

              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fill: "#64748b", fontSize: 12 }}
              />

              <Tooltip
                formatter={(value) => [
                  `${value}%`,
                  "Attendance",
                ]}
              />

              <ReferenceLine
                y={75}
                stroke="#dc2626"
                strokeDasharray="6 5"
              />

              <Legend />

              <Bar
                dataKey="attendance"
                name="Attendance"
                fill="#8b5cf6"
                radius={[6, 6, 0, 0]}
              >
                <LabelList
                  dataKey="attendance"
                  position="top"
                  formatter={(value) => `${value}%`}
                  fill="#334155"
                  fontSize={11}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export default Analytics;
