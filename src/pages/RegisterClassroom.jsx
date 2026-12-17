
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Navigation, ShieldCheck, LocateFixed } from "lucide-react";
import API_BASE_URL from "../api";

function RegisterClassroom() {
  const navigate = useNavigate();

  const [classroomName, setClassroomName] = useState("");
  const [location, setLocation] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [registering, setRegistering] = useState(false);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
      return;
    }

    setGettingLocation(true);
    setLocation(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocation({ latitude, longitude, accuracy });
        setGettingLocation(false);
      },
      (error) => {
        console.error("Location error:", error);
        alert("Unable to fetch location. Please enable GPS and allow location permission.");
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  const handleRegisterClassroom = async (e) => {
    e.preventDefault();

    if (!classroomName.trim()) {
      alert("Please enter a classroom name.");
      return;
    }

    if (!location) {
      alert("Please fetch your current location first.");
      return;
    }

    if (location.accuracy > 50) {
      alert(`GPS accuracy is too low (${Math.round(location.accuracy)} metres). Try again in an open area.`);
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      alert("Please login first.");
      navigate("/login");
      return;
    }

    setRegistering(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/classrooms`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          classroom_name: classroomName.trim(),
          latitude: location.latitude,
          longitude: location.longitude,
          allowed_radius: 25,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to register classroom.");
      }

      alert("Classroom registered successfully!");
      setClassroomName("");
      setLocation(null);
    } catch (error) {
      console.error("Classroom registration error:", error);
      alert(error.message || "Unable to register classroom.");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="register-classroom-page">
      <div className="register-classroom-container">

        <div className="register-classroom-header">
          <div className="register-classroom-icon">
            <MapPin size={30} />
          </div>
          <span className="register-classroom-tag">LOCATION MANAGEMENT</span>
          <h1>Register New Classroom</h1>
          <p>
            Set up your classroom location once. You can select it whenever
            you create a new attendance session.
          </p>
        </div>

        <div className="register-classroom-card">
          <div className="register-card-heading">
            <div>
              <h2>Classroom Details</h2>
              <p>Enter the details of your teaching location.</p>
            </div>
            <div className="register-heading-icon">
              <LocateFixed size={23} />
            </div>
          </div>

          <form onSubmit={handleRegisterClassroom}>

            <div className="register-classroom-field">
              <label>Classroom Name</label>
              <input
                type="text"
                value={classroomName}
                onChange={(e) => setClassroomName(e.target.value)}
                placeholder="e.g. CSE Lecture Hall 1"
                required
              />
              <small>Choose a recognizable name for your classroom.</small>
            </div>

            <div className="register-classroom-field">
              <label>Classroom GPS Location</label>

              <button
                type="button"
                onClick={getCurrentLocation}
                disabled={gettingLocation}
                className="classroom-location-btn"
              >
                <Navigation size={18} />
                {gettingLocation ? "Fetching your location..." : "Detect My Current Location"}
              </button>
            </div>

            {location && (
              <div className="classroom-location-preview">
                <div className="location-preview-heading">
                  <ShieldCheck size={21} />
                  <strong>Location Captured Successfully</strong>
                </div>

                <div className="location-coordinates">
                  <div>
                    <span>Latitude</span>
                    <strong>{location.latitude.toFixed(7)}</strong>
                  </div>
                  <div>
                    <span>Longitude</span>
                    <strong>{location.longitude.toFixed(7)}</strong>
                  </div>
                  <div>
                    <span>GPS Accuracy</span>
                    <strong>±{Math.round(location.accuracy)} metres</strong>
                  </div>
                </div>

                <div className="radius-info">
                  <MapPin size={18} />
                  <span>Allowed attendance radius</span>
                  <strong>25 metres</strong>
                </div>
              </div>
            )}

            <div className="register-security-note">
              <ShieldCheck size={19} />
              <p>
                Students must be within the registered classroom radius
                to mark their attendance.
              </p>
            </div>

            <button
              type="submit"
              disabled={registering || gettingLocation}
              className="register-classroom-btn"
            >
              {registering ? "Registering Classroom..." : "Register Classroom"}
            </button>

          </form>
        </div>

        <p className="register-footer">
          <ShieldCheck size={15} />
          Secure GPS-based classroom registration
        </p>

      </div>
    </div>
  );
}

export default RegisterClassroom;
