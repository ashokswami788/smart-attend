
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  Search,
  Mail,
} from "lucide-react";
import API_BASE_URL from "../api";

function Students() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSection, setSelectedSection] =
    useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const storedUser =
          sessionStorage.getItem("user");

        const token =
          sessionStorage.getItem("token");

        if (!storedUser || !token) {
          setError("Please login first.");
          setLoading(false);
          return;
        }

        const user = JSON.parse(storedUser);

        if (user.role !== "teacher") {
          setError(
            "Only teachers can view students."
          );
          setLoading(false);
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/api/teacher/students/${user.id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setError(
            data.message ||
              "Failed to fetch students."
          );
          setLoading(false);
          return;
        }

        const studentList =
          Array.isArray(data)
            ? data
            : data.students || [];

        const formattedStudents =
          studentList.map((student) => ({
            ...student,

            rollNo:
              student.rollNo ||
              student.roll_number ||
              "Not added",

            attendance:
              Number(student.attendance) || 0,
          }));

        setStudents(formattedStudents);
      } catch (error) {
        console.error(
          "Student fetch error:",
          error
        );

        setError(
          "Cannot connect to backend."
        );
      } finally {
        setLoading(false);
      }
    };

    loadStudents();
  }, []);

  const filteredStudents = students.filter(
    (student) => {
      const searchText =
        search.toLowerCase();

      const matchesSearch =
        (student.name || "")
          .toLowerCase()
          .includes(searchText) ||
        (student.email || "")
          .toLowerCase()
          .includes(searchText) ||
        (student.rollNo || "")
          .toLowerCase()
          .includes(searchText);

      const matchesSection =
        selectedSection === "ALL" ||
        student.section === selectedSection;

      return (
        matchesSearch &&
        matchesSection
      );
    }
  );

  const sections = [
    ...new Set(
      students
        .map((student) => student.section)
        .filter(Boolean)
    ),
  ];

  return (
    <div className="students-page">
      <div className="students-container">

        <Link
          to="/teacher"
          className="students-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="students-header">
          <div>
            <h1>Students</h1>

            <p>
              View students and their attendance
              performance.
            </p>
          </div>

          <div className="students-total">
            <Users size={20} />

            <span>
              {students.length} Students
            </span>
          </div>
        </div>

        <div className="students-toolbar">

          <div className="student-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search student..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          <select
            className="section-select"
            value={selectedSection}
            onChange={(e) =>
              setSelectedSection(
                e.target.value
              )
            }
          >
            <option value="ALL">
              All Sections
            </option>

            {sections.map((section) => (
              <option
                key={section}
                value={section}
              >
                CSE-{section}
              </option>
            ))}
          </select>

        </div>

        <div className="students-card">

          <div className="students-table-header">
            <span>#</span>
            <span>Student</span>
            <span>Roll Number</span>
            <span>Email</span>
            <span>Attendance</span>
          </div>

          {loading && (
            <div
              style={{
                padding: "40px",
                textAlign: "center",
                color: "#64748b",
              }}
            >
              Loading students...
            </div>
          )}

          {!loading && error && (
            <div
              style={{
                padding: "40px",
                textAlign: "center",
                color: "#dc2626",
              }}
            >
              {error}
            </div>
          )}

          {!loading &&
            !error &&
            filteredStudents.length === 0 && (
              <div
                style={{
                  padding: "40px",
                  textAlign: "center",
                  color: "#64748b",
                }}
              >
                No students found.
              </div>
            )}

          {!loading &&
            !error &&
            filteredStudents.map(
              (student, index) => (
                <div
                  className="student-row"
                  key={student.id}
                >
                  <span className="student-number">
                    {index + 1}
                  </span>

                  <div className="student-name">
                    <div className="student-mini-avatar">
                      {(student.name || "S")
                        .split(" ")
                        .map(
                          (word) => word[0]
                        )
                        .join("")
                        .toUpperCase()}
                    </div>

                    <Link
                      to={`/teacher/students/${student.id}`}
                      style={{
                        color: "inherit",
                        textDecoration: "none",
                        cursor: "pointer",
                        fontWeight: "600",
                      }}
                    >
                      {student.name}
                    </Link>
                  </div>

                  <span>
                    {student.rollNo}
                  </span>

                  <span className="student-email">
                    <Mail size={15} />
                    {student.email}
                  </span>

                  <span
                    className={
                      student.attendance >= 75
                        ? "attendance-good"
                        : "attendance-warning"
                    }
                  >
                    {student.attendance}%
                  </span>
                </div>
              )
            )}

        </div>

      </div>
    </div>
  );
}

export default Students;
