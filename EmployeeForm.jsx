import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../utils/api";

function EmployeeForm() {
  const [departments, setDepartments] = useState([]);
  const [skills, setSkills] = useState([]);
  const [formState, setFormState] = useState({
    name: "",
    email: "",
    phone: "",
    department_id: "",
    position: "",
    salary: "",
    hire_date: "",
    skill_ids: [],
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [resume, setResume] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [existingDocs, setExistingDocs] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  useEffect(() => {
    // Load masters
    Promise.all([
      api.get("/master/departments"),
      api.get("/master/skills")
    ])
      .then(([deptRes, skillRes]) => {
        setDepartments(Array.isArray(deptRes.data) ? deptRes.data : []);
        setSkills(Array.isArray(skillRes.data) ? skillRes.data : []);
      })
      .catch(() => setError("Unable to load departments and skills."));

    if (!isEdit) return;

    // Load employee details
    api.get(`/employees/${id}`)
      .then((res) => {
        if (res.data.message) {
          setError(res.data.message);
          return;
        }

        const data = res.data;
        setFormState({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          department_id: data.department_id || "",
          position: data.position || "",
          salary: data.salary || "",
          hire_date: data.hire_date ? data.hire_date.substring(0, 10) : "",
          skill_ids: data.skill_ids ? String(data.skill_ids).split(",").map(Number) : [],
        });
        setExistingDocs(data.documents || []);
      })
      .catch(() => setError("Unable to load employee details."));
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleMultiSelect = (e) => {
    const values = Array.from(e.target.selectedOptions).map((option) => Number(option.value));
    setFormState((prev) => ({ ...prev, skill_ids: values }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    const formData = new FormData();
    Object.entries(formState).forEach(([field, value]) => {
      if (field === "skill_ids") {
        formData.append(field, JSON.stringify(value));
      } else {
        formData.append(field, value || "");
      }
    });

    if (profilePicture) formData.append("profile_picture", profilePicture);
    if (resume) formData.append("resume", resume);
    Array.from(documents).forEach((file) => formData.append("documents", file));

    try {
      if (isEdit) {
        await api.put(`/employees/${id}`, formData);
        setSuccess("Employee updated successfully.");
      } else {
        await api.post("/employees", formData);
        setSuccess("Employee created successfully.");
      }
      setTimeout(() => navigate("/employees"), 1200);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Server error while saving employee.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{isEdit ? "Modify Staff Record" : "Add Staff Member"}</h2>
          <p>{isEdit ? "Edit the profile and skill definitions." : "Register a new profile in the database."}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate("/employees")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Back to Directory
        </button>
      </div>

      <div className="form-card">
        {error && <p className="error-message">{error}</p>}
        {success && <p className="success-message">{success}</p>}

        <form onSubmit={handleSubmit}>
          {/* Section: Basic Info */}
          <div style={{ marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Personal Information
            </div>
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label>Full Name*</label>
              <input name="name" value={formState.name} onChange={handleChange} placeholder="John Doe" required />
            </div>
            <div className="form-row">
              <label>Email Address*</label>
              <input name="email" type="email" value={formState.email} onChange={handleChange} placeholder="john.doe@company.com" required />
            </div>
            <div className="form-row">
              <label>Phone Number</label>
              <input name="phone" value={formState.phone} onChange={handleChange} placeholder="+1 (555) 000-0000" />
            </div>
            <div className="form-row">
              <label>Department*</label>
              <select name="department_id" value={formState.department_id} onChange={handleChange} required>
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Section: Employment */}
          <div style={{ borderTop: "1px solid var(--slate-700)", marginTop: "8px", paddingTop: "24px", marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
              Employment Details
            </div>
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label>Job Position</label>
              <input name="position" value={formState.position} onChange={handleChange} placeholder="Software Engineer" />
            </div>
            <div className="form-row">
              <label>Salary (USD)</label>
              <input name="salary" type="number" step="0.01" value={formState.salary} onChange={handleChange} placeholder="85000" />
            </div>
            <div className="form-row">
              <label>Hire Date</label>
              <input name="hire_date" type="date" value={formState.hire_date} onChange={handleChange} />
            </div>
            <div className="form-row">
              <label>Skills (Hold Ctrl/Cmd to select multiple)</label>
              <select name="skill_ids" multiple value={formState.skill_ids} onChange={handleMultiSelect}>
                {skills.map((skill) => (
                  <option key={skill.id} value={skill.id}>{skill.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Section: Documents */}
          <div style={{ borderTop: "1px solid var(--slate-700)", marginTop: "8px", paddingTop: "24px", marginBottom: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--slate-400)", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Documents & Files
            </div>
          </div>
          <div className="form-grid">
            <div className="form-row">
              <label>Profile Picture</label>
              <input type="file" accept="image/*" onChange={(e) => setProfilePicture(e.target.files[0])} />
            </div>
            <div className="form-row">
              <label>CV / Resume Document</label>
              <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={(e) => setResume(e.target.files[0])} />
            </div>
            <div className="form-row" style={{ gridColumn: "span 2" }}>
              <label>Additional Certifications & Documents</label>
              <input type="file" multiple onChange={(e) => setDocuments(e.target.files)} />
            </div>
          </div>

          {existingDocs.length > 0 && (
            <div style={{ marginTop: "16px", background: "var(--slate-800)", padding: "16px", borderRadius: "8px", border: "1px solid var(--slate-700)" }}>
              <div style={{ fontSize: "12px", fontWeight: "600", marginBottom: "8px", color: "var(--slate-400)", textTransform: "uppercase" }}>Existing Files</div>
              <ul style={{ paddingLeft: "20px", fontSize: "13px", color: "var(--slate-500)" }}>
                {existingDocs.map((doc) => (
                  <li key={doc.id}>{doc.file_name}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate("/employees")}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : isEdit ? "Save Profile" : "Register Employee"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EmployeeForm;
