import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import ScanQR from "./pages/ScanQR";
import MyAttendance from "./pages/MyAttendance";
import StudentProfile from "./pages/StudentProfile";
import TeacherDashboard from "./pages/TeacherDashboard";
import CreateSession from "./pages/CreateSession";
import TeacherQR from "./pages/TeacherQR";
import LiveAttendance from "./pages/LiveAttendance";
import AttendanceSession from "./pages/AttendanceSession";
import Students from "./pages/Students";
import StudentDetails from "./pages/StudentDetails";
import Reports from "./pages/Reports";
import Analytics from "./pages/Analytics"; 
import RegisterClassroom from "./pages/RegisterClassroom";


/* =========================
   ACCESS DENIED
========================= */

function AccessDenied() {
  const storedUser = sessionStorage.getItem("user");

  let user = null;

  try {
    if (storedUser) {
      user = JSON.parse(storedUser);
    }
  } catch  {
    user = null;
  }

  const goToDashboard = () => {
    if (user?.role === "student") {
      window.location.href = "/student";
    } else if (user?.role === "teacher") {
      window.location.href = "/teacher";
    } else {
      window.location.href = "/login";
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc",
        padding: "20px",
      }}
    >
      <div
        style={{
          background: "white",
          padding: "40px",
          borderRadius: "12px",
          textAlign: "center",
          maxWidth: "450px",
          width: "100%",
          boxShadow:
            "0 4px 20px rgba(0, 0, 0, 0.08)",
        }}
      >
        <div
          style={{
            fontSize: "50px",
            marginBottom: "15px",
          }}
        >
          🚫
        </div>

        <h1
          style={{
            marginBottom: "10px",
            color: "#111827",
          }}
        >
          Access Denied
        </h1>

        <p
          style={{
            color: "#6b7280",
            lineHeight: "1.6",
            marginBottom: "25px",
          }}
        >
          You are logged in as{" "}
          <strong>
            {user?.role === "student"
              ? "Student"
              : "Teacher"}
          </strong>
          .
          <br />
          You don't have permission to access
          this page.
        </p>

        <button
          onClick={goToDashboard}
          style={{
            padding: "12px 22px",
            border: "none",
            borderRadius: "8px",
            background: "#2563eb",
            color: "white",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          Go to My Dashboard
        </button>
      </div>
    </div>
  );
}


/* =========================
   PROTECTED ROUTE
========================= */

function ProtectedRoute({
  children,
  allowedRole,
}) {
  const storedUser =
    sessionStorage.getItem("user");

  // Not logged in
  if (!storedUser) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch  {
    sessionStorage.removeItem("user");

    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  // Wrong role
  if (user.role !== allowedRole) {
    return <AccessDenied />;
  }

  // Correct role
  return children;
}


function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =========================
            PUBLIC ROUTES
        ========================= */}

        <Route
          path="/"
          element={<Landing />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />


        {/* =========================
            STUDENT ROUTES
        ========================= */}

        <Route
          path="/student"
          element={
            <ProtectedRoute
              allowedRole="student"
            >
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/scan"
          element={
            <ProtectedRoute
              allowedRole="student"
            >
              <ScanQR />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/attendance"
          element={
            <ProtectedRoute
              allowedRole="student"
            >
              <MyAttendance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/profile"
          element={
            <ProtectedRoute
              allowedRole="student"
            >
              <StudentProfile />
            </ProtectedRoute>
          }
        />


        {/* =========================
            TEACHER ROUTES
        ========================= */}

        <Route
          path="/teacher"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />

        <Route
  path="/teacher/register-classroom"
  element={
    <ProtectedRoute allowedRole="teacher">
      <RegisterClassroom />
    </ProtectedRoute>
  }
/>


        <Route
          path="/teacher/create-session"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <CreateSession />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/qr"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <TeacherQR />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/live-attendance"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <LiveAttendance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/sessions"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <AttendanceSession />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/students"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <Students />
            </ProtectedRoute>
          }
        />

        {/* Student attendance details */}
        <Route
          path="/teacher/students/:studentId"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <StudentDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/reports"
          element={
            <ProtectedRoute
              allowedRole="teacher"
            >
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route
  path="/teacher/analytics"
  element={
    <ProtectedRoute allowedRole="teacher">
      <Analytics />
    </ProtectedRoute>
  }
/>

      </Routes>
    </BrowserRouter>
  );
}

export default App;