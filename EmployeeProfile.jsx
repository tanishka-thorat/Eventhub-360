import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function EmployeeProfile() {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({});
  const [profileImage, setProfileImage] = useState(null);
  const [cvImage, setCvImage] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/");
      return;
    }

    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      setFormData({
        name: userData.name || "",
        email: userData.email || "",
        employmentId: userData.employmentId || "",
        joiningDate: userData.joiningDate ? userData.joiningDate.substring(0, 10) : "",
      });
    }
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleProfileImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImage(file);
      setSuccess("");
    }
  };

  const handleCvImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setCvImage(file);
      setSuccess("");
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    if (!formData.name || !formData.email || !formData.employmentId || !formData.joiningDate) {
      setError("All fields are required.");
      setSaving(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("email", formData.email);
      formDataToSend.append("employmentId", formData.employmentId);
      formDataToSend.append("joiningDate", formData.joiningDate);
      if (profileImage) formDataToSend.append("profileImage", profileImage);
      if (cvImage) formDataToSend.append("cvImage", cvImage);

      const response = await api.post("/employees/profile", formDataToSend);

      // Update localStorage with new user data
      const updatedUser = { ...user, ...formData };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setSuccess("Profile saved successfully!");
      setProfileImage(null);
      setCvImage(null);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="loading-container">
        Loading profile details...
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>My Profile</h2>
          <p>Update your personal information, contact email, and corporate documents.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={() => navigate("/dashboard")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            Dashboard
          </button>
          <button className="btn btn-primary" onClick={() => navigate("/apply-leave")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            Apply Leave
          </button>
        </div>
      </div>

      <div className="split-layout">
        {/* Profile Info Header Panel */}
        <div className="info-pane" style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "16px" }}>
          <div style={{
            width: "96px",
            height: "96px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--indigo-500), var(--indigo-400))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: "36px",
            fontWeight: "700",
            boxShadow: "0 8px 24px rgba(99, 102, 241, 0.4)",
          }}>
            {user.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <h3 style={{ borderBottom: "none", paddingBottom: 0, marginBottom: "4px" }}>{user.name}</h3>
            <div style={{ fontSize: "13px", color: "var(--slate-400)" }}>{user.email}</div>
          </div>
          <div style={{ marginTop: "8px" }}>
            <span className="badge badge-info">{user.role || "Employee"}</span>
          </div>
        </div>

        {/* Profile Edit Form */}
        <div className="form-card" style={{ maxWidth: "100%" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "600", color: "var(--slate-100)", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Edit Profile Information
          </h3>
          
          {error && <p className="error-message">{error}</p>}
          {success && <p className="success-message">{success}</p>}

          <form onSubmit={handleSaveProfile}>
            <div className="form-grid">
              <div className="form-row">
                <label>Full Name*</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="form-row">
                <label>Email Address*</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div className="form-row">
                <label>Employment ID*</label>
                <input
                  type="text"
                  name="employmentId"
                  value={formData.employmentId}
                  onChange={handleInputChange}
                  placeholder="EMP-0001"
                  required
                />
              </div>

              <div className="form-row">
                <label>Joining Date*</label>
                <input
                  type="date"
                  name="joiningDate"
                  value={formData.joiningDate}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-row">
                <label>Profile Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageChange}
                />
                {profileImage && <p className="file-selected" style={{ color: "var(--indigo-400)", fontSize: "11px", marginTop: "4px" }}>Selected: {profileImage.name}</p>}
              </div>

              <div className="form-row">
                <label>CV / Resume Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCvImageChange}
                />
                {cvImage && <p className="file-selected" style={{ color: "var(--indigo-400)", fontSize: "11px", marginTop: "4px" }}>Selected: {cvImage.name}</p>}
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving Changes..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EmployeeProfile;
