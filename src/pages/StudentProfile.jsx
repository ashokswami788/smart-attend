
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Mail,
  GraduationCap,
  Hash,
  Calendar,
  Save,
} from "lucide-react";

function StudentProfile() {
  const savedUser = sessionStorage.getItem("user");

  let loggedInUser = null;

  try {
    if (savedUser) {
      loggedInUser = JSON.parse(savedUser);
    }
  } catch (error) {
    console.error("Failed to read user data:", error);
  }

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [rollNumber, setRollNumber] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /*
  ==================================================
  FETCH STUDENT PROFILE
  ==================================================
  */

  useEffect(() => {
    if (!loggedInUser?.id) {
      const timeout = setTimeout(() => {
        setLoading(false);
      }, 0);

      return () => clearTimeout(timeout);
    }

    fetch(
      `http://localhost:5000/api/student/profile/${loggedInUser.id}`
    )
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch profile"
          );
        }

        return data;
      })
      .then((data) => {
        const studentProfile = data.profile;

        setProfile(studentProfile);

        setRollNumber(
          studentProfile.roll_number || ""
        );

        setBranch(
          studentProfile.branch || ""
        );

        setSemester(
          studentProfile.semester
            ? String(studentProfile.semester)
            : ""
        );

        setLoading(false);
      })
      .catch((error) => {
        console.error(
          "Profile fetch error:",
          error
        );

        setError(
          "Failed to load profile. Please try again."
        );

        setLoading(false);
      });
  }, [loggedInUser?.id]);

  /*
  ==================================================
  SAVE STUDENT PROFILE
  ==================================================
  */

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !rollNumber.trim() ||
      !branch.trim() ||
      !semester
    ) {
      setError(
        "Please fill all profile fields."
      );

      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `http://localhost:5000/api/student/profile/${loggedInUser.id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            roll_number: rollNumber.trim(),
            branch: branch.trim(),
            semester: Number(semester),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Failed to update profile"
        );
      }

      /*
      Fetch the complete profile again
      */

      const profileResponse = await fetch(
        `http://localhost:5000/api/student/profile/${loggedInUser.id}`
      );

      const profileData =
        await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          "Profile updated, but failed to reload profile."
        );
      }

      setProfile(profileData.profile);

      setRollNumber(
        profileData.profile.roll_number || ""
      );

      setBranch(
        profileData.profile.branch || ""
      );

      setSemester(
        profileData.profile.semester
          ? String(profileData.profile.semester)
          : ""
      );

      setSuccess(
        "Profile updated successfully!"
      );
    } catch (error) {
      console.error(
        "Profile update error:",
        error
      );

      setError(
        error.message ||
          "Failed to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  /*
  ==================================================
  PROFILE DATA
  ==================================================
  */

  const name =
    profile?.name ||
    loggedInUser?.name ||
    "Student";

  const email =
    profile?.email ||
    loggedInUser?.email ||
    "Not available";

  const section =
    profile?.section ||
    loggedInUser?.section ||
    "Not available";

  const isProfileComplete =
    profile?.roll_number &&
    profile?.branch &&
    profile?.semester;

  const initials = name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  /*
  ==================================================
  LOADING
  ==================================================
  */

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  /*
  ==================================================
  PAGE
  ==================================================
  */

  return (
    <div className="profile-page">

      <div className="profile-container">

        <Link
          to="/student"
          className="profile-back"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="profile-header">

          <div className="profile-avatar">
            {initials}
          </div>

          <div>
            <h1>{name}</h1>

            <p>
              Computer Science & Engineering
            </p>
          </div>

        </div>

        {!isProfileComplete ? (
          /*
          ==============================================
          COMPLETE PROFILE
          ==============================================
          */

          <section className="profile-card">

            <h2>Complete Your Profile</h2>

            <p>
              Please complete your academic
              information to continue.
            </p>

            {error && (
              <p
                style={{
                  color: "red",
                  marginTop: "15px",
                }}
              >
                {error}
              </p>
            )}

            {success && (
              <p
                style={{
                  color: "green",
                  marginTop: "15px",
                }}
              >
                {success}
              </p>
            )}

            <form className="profile-completion-form" onSubmit={handleSubmit}>

              <div className="profile-grid">

                {/* Full Name */}

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <User size={19} />
                  </div>

                  <div>
                    <span>Full Name</span>
                    <strong>{name}</strong>
                  </div>

                </div>

                {/* Email */}

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <Mail size={19} />
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{email}</strong>
                  </div>

                </div>

                {/* Section */}

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <GraduationCap size={19} />
                  </div>

                  <div>
                    <span>Section</span>
                    <strong>{section}</strong>
                  </div>

                </div>

                {/* Roll Number */}

                <div className="profile-form-field">

                  <label htmlFor="rollNumber">
                    Roll Number
                  </label>

                  <input
                    id="rollNumber"
                    type="text"
                    value={rollNumber}
                    onChange={(event) =>
                      setRollNumber(
                        event.target.value
                      )
                    }
                    placeholder="Enter your roll number"
                    required
                  />

                </div>

                {/* Branch */}

                <div className="profile-form-field">

                  <label htmlFor="branch">
                    Branch
                  </label>

                  <select
                    id="branch"
                    value={branch}
                    onChange={(event) =>
                      setBranch(
                        event.target.value
                      )
                    }
                    required
                  >
                    <option value="">
                      Select Branch
                    </option>

                    <option value="Computer Science & Engineering">
                      Computer Science & Engineering
                    </option>

                    <option value="Electronics & Communication Engineering">
                      Electronics & Communication Engineering
                    </option>

                    <option value="Electrical Engineering">
                      Electrical Engineering
                    </option>

                    <option value="Mechanical Engineering">
                      Mechanical Engineering
                    </option>

                    <option value="Civil Engineering">
                      Civil Engineering
                    </option>
                  </select>

                </div>

                {/* Semester */}

                <div className="profile-form-field">

                  <label htmlFor="semester">
                    Semester
                  </label>

                  <select
                    id="semester"
                    value={semester}
                    onChange={(event) =>
                      setSemester(
                        event.target.value
                      )
                    }
                    required
                  >
                    <option value="">
                      Select Semester
                    </option>

                    <option value="1">
                      1st Semester
                    </option>

                    <option value="2">
                      2nd Semester
                    </option>

                    <option value="3">
                      3rd Semester
                    </option>

                    <option value="4">
                      4th Semester
                    </option>

                    <option value="5">
                      5th Semester
                    </option>

                    <option value="6">
                      6th Semester
                    </option>

                    <option value="7">
                      7th Semester
                    </option>

                    <option value="8">
                      8th Semester
                    </option>

                  </select>

                </div>

              </div>

              <button
                type="submit"
                className="profile-save-btn"
                disabled={saving}
              >
                <Save size={18} />

                {saving
                  ? "Saving..."
                  : "Save Profile"}
              </button>

            </form>

          </section>

        ) : (
          /*
          ==============================================
          NORMAL PROFILE
          ==============================================
          */

          <>

            <section className="profile-card">

              <h2>Personal Information</h2>

              <div className="profile-grid">

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <User size={19} />
                  </div>

                  <div>
                    <span>Full Name</span>
                    <strong>{name}</strong>
                  </div>

                </div>

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <Mail size={19} />
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{email}</strong>
                  </div>

                </div>

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <Hash size={19} />
                  </div>

                  <div>
                    <span>Roll Number</span>
                    <strong>
                      {profile.roll_number}
                    </strong>
                  </div>

                </div>

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <GraduationCap size={19} />
                  </div>

                  <div>
                    <span>Branch</span>
                    <strong>
                      {profile.branch}
                    </strong>
                  </div>

                </div>

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <Calendar size={19} />
                  </div>

                  <div>
                    <span>Semester</span>
                    <strong>
                      {profile.semester}th Semester
                    </strong>
                  </div>

                </div>

                <div className="profile-field">

                  <div className="profile-field-icon">
                    <GraduationCap size={19} />
                  </div>

                  <div>
                    <span>Section</span>
                    <strong>
                      {section}
                    </strong>
                  </div>

                </div>

              </div>

            </section>

            <section className="profile-card">

              <h2>Account Information</h2>

              <div className="account-status">

                <div>
                  <span>Account Status</span>
                  <strong>Active</strong>
                </div>

                <span className="active-badge">
                  Active
                </span>

              </div>

            </section>

          </>

        )}

      </div>

    </div>
  );
}

export default StudentProfile;
