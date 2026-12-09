import { Link } from "react-router-dom";

function Landing() {
  return (
    <div className="app">
      <header className="navbar">
        <div className="logo">
          Smart<span>Attend</span>
        </div>

        <nav>
          <Link to="/">Home</Link>
          <a href="#features">Features</a>
          <a href="#about">About</a>

          <Link to="/login" className="login-btn">
            Login
          </Link>
        </nav>
      </header>

      <main className="hero">
        <div className="hero-content">
          <p className="tagline">SMART ATTENDANCE SYSTEM</p>

          <h1>
            Attendance made
            <br />
            <span>simple & smart.</span>
          </h1>

          <p className="description">
            Manage attendance effortlessly with QR-based
            attendance, real-time tracking and smart analytics.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="primary-btn">
              Get Started
            </Link>

            <a href="#features" className="secondary-btn">
              Learn More
            </a>
          </div>
        </div>

        <div className="hero-card">
          <div className="card-header">
            <span>Today's Attendance</span>
            <span className="live">● Live</span>
          </div>

          <div className="attendance-circle">
            <strong>92%</strong>
            <span>Present</span>
          </div>

          <div className="stats">
            <div>
              <strong>58</strong>
              <span>Present</span>
            </div>

            <div>
              <strong>5</strong>
              <span>Absent</span>
            </div>

            <div>
              <strong>63</strong>
              <span>Total</span>
            </div>
          </div>
        </div>
      </main>

      <section className="features" id="features">
        <div>
          <h3>📱 QR Attendance</h3>
          <p>Mark attendance quickly by scanning a QR code.</p>
        </div>

        <div>
          <h3>⚡ Real-time Tracking</h3>
          <p>Teachers can monitor attendance as it happens.</p>
        </div>

        <div>
          <h3>📊 Smart Reports</h3>
          <p>Track attendance percentages and generate reports.</p>
        </div>
      </section>

      <section id="about"></section>
    </div>
  );
}

export default Landing;