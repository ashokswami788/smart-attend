
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_BASE_URL from "../api";

function Login() {
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState("student");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed");
        return;
      }

      /* =========================
         CHECK SELECTED ACCOUNT TYPE
      ========================= */

      if (data.user.role !== accountType) {
        setError(
          `This account is registered as a ${data.user.role}. Please select "${data.user.role === "student" ? "Student" : "Teacher"}" to continue.`
        );

        return;
      }

      /* =========================
         LOGIN SUCCESS
      ========================= */

      sessionStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      sessionStorage.setItem(
        "token",
        data.token
      );

      if (data.user.role === "student") {
        navigate("/student");
      } else if (data.user.role === "teacher") {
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

        <h1>Welcome back</h1>

        <p className="auth-subtitle">
          Login to manage your attendance
        </p>

        <form onSubmit={handleSubmit}>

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
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <label>Login As</label>

          <select
            value={accountType}
            onChange={(e) =>
              setAccountType(e.target.value)
            }
          >
            <option value="student">
              Student
            </option>

            <option value="teacher">
              Teacher
            </option>
          </select>

          {error && (
            <p className="auth-error">
              {error}
            </p>
          )}

          <div className="forgot">
            <a href="#">
              Forgot password?
            </a>
          </div>

          <button
            type="submit"
            className="auth-btn"
            disabled={loading}
          >
            {loading
              ? "Logging in..."
              : "Login"}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account?{" "}
          <Link to="/register">
            Create one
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

export default Login;
