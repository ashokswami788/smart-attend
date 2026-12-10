
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_BASE_URL from "../api";

function Register() {
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState("student");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    section: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleAccountTypeChange = (e) => {
    const type = e.target.value;

    setAccountType(type);

    // Clear section when switching to teacher
    if (type === "teacher") {
      setFormData({
        ...formData,
        section: "",
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    // Student must select a section
    if (accountType === "student" && !formData.section) {
      setError("Please select your section.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            role: accountType,
            section:
              accountType === "student"
                ? formData.section
                : null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ||
            data.message ||
            "Registration failed"
        );
        return;
      }

      // Save the newly registered user for this browser tab
      sessionStorage.setItem(
        "user",
        JSON.stringify({
          id: data.userId,
          name: formData.name,
          email: formData.email,
          role: accountType,
          section:
            accountType === "student"
              ? formData.section
              : null,
        })
      );

      alert("Account created successfully!");

      if (accountType === "student") {
        navigate("/student");
      } else {
        navigate("/teacher");
      }
    } catch (err) {
      console.error(err);
      setError("Cannot connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="auth-logo">
          Smart<span>Attend</span>
        </div>

        <h1>Create account</h1>

        <p className="auth-subtitle">
          Join SmartAttend today
        </p>

        <form onSubmit={handleSubmit}>

          <label>Full Name</label>

          <input
            type="text"
            name="name"
            placeholder="Enter your name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Email</label>

          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <label>Account Type</label>

          <select
            value={accountType}
            onChange={handleAccountTypeChange}
          >
            <option value="student">
              Student
            </option>

            <option value="teacher">
              Teacher
            </option>
          </select>

          {accountType === "student" && (
            <>
              <label>Section</label>

              <select
                name="section"
                value={formData.section}
                onChange={handleChange}
                required
              >
                <option value="">
                  Select your section
                </option>

                <option value="A">
                  Section A
                </option>

                <option value="B">
                  Section B
                </option>

                <option value="C">
                  Section C
                </option>
              </select>
            </>
          )}

          {error && (
            <p className="auth-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-btn"
            disabled={loading}
          >
            {loading
              ? "Creating Account..."
              : "Create Account"}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/login">
            Login
          </Link>
        </p>

        <Link
          to="/"
          className="back-home"
        >
          ← Back to Home
        </Link>

      </div>
    </div>
  );
}

export default Register;
