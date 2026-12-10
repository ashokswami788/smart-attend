
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Mail,
  Hash,
  BookOpen,
  GraduationCap,
  Layers,
} from "lucide-react";
import API_BASE_URL from "../api";

function StudentDetails() {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/api/teacher/student/${studentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch student details"
          );
        }

        setStudent(data.student);
      } catch (err) {
        console.error("Error fetching student:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStudent();
  }, [studentId, navigate]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "18px",
          color: "#64748b",
        }}
      >
        Loading student details...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          padding: "40px",
        }}
      >
        <div
          style={{
            maxWidth: "1000px",
            margin: "0 auto",
          }}
        >
          <Link
            to="/teacher/students"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              textDecoration: "none",
              color: "#2563eb",
              fontWeight: "600",
              marginBottom: "30px",
            }}
          >
            <ArrowLeft size={18} />
            Back to Students
          </Link>

          <div
            style={{
              background: "white",
              borderRadius: "16px",
              padding: "40px",
              boxShadow:
                "0 4px 20px rgba(0, 0, 0, 0.06)",
              color: "#dc2626",
            }}
          >
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "40px",
      }}
    >
      <div
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
        }}
      >
        <Link
          to="/teacher/students"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            textDecoration: "none",
            color: "#2563eb",
            fontWeight: "600",
            marginBottom: "30px",
          }}
        >
          <ArrowLeft size={18} />
          Back to Students
        </Link>

        <div
          style={{
            background: "white",
            borderRadius: "16px",
            padding: "40px",
            boxShadow:
              "0 4px 20px rgba(0, 0, 0, 0.06)",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
              marginBottom: "35px",
            }}
          >
            <div
              style={{
                width: "80px",
                height: "80px",
                borderRadius: "50%",
                background: "#eff6ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <User
                size={38}
                color="#2563eb"
              />
            </div>

            <div>
              <h1
                style={{
                  margin: "0 0 6px",
                  color: "#111827",
                  fontSize: "28px",
                }}
              >
                {student.name}
              </h1>

              <p
                style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "15px",
                }}
              >
                Student ID: {student.id}
              </p>
            </div>
          </div>

          {/* Student Information */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {/* Email */}
            <div
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                  color: "#64748b",
                }}
              >
                <Mail size={18} />
                <span>Email</span>
              </div>

              <strong
                style={{
                  color: "#111827",
                  wordBreak: "break-word",
                }}
              >
                {student.email}
              </strong>
            </div>

            {/* Roll Number */}
            <div
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                  color: "#64748b",
                }}
              >
                <Hash size={18} />
                <span>Roll Number</span>
              </div>

              <strong style={{ color: "#111827" }}>
                {student.roll_number || "Not Added"}
              </strong>
            </div>

            {/* Section */}
            <div
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                  color: "#64748b",
                }}
              >
                <Layers size={18} />
                <span>Section</span>
              </div>

              <strong style={{ color: "#111827" }}>
                {student.section || "Not Added"}
              </strong>
            </div>

            {/* Branch */}
            <div
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                  color: "#64748b",
                }}
              >
                <BookOpen size={18} />
                <span>Branch</span>
              </div>

              <strong style={{ color: "#111827" }}>
                {student.branch || "Not Added"}
              </strong>
            </div>

            {/* Semester */}
            <div
              style={{
                padding: "20px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                  color: "#64748b",
                }}
              >
                <GraduationCap size={18} />
                <span>Semester</span>
              </div>

              <strong style={{ color: "#111827" }}>
                {student.semester || "Not Added"}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentDetails;
