import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const loadEmployees = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/employees");
      setEmployees(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
      setError("Unable to load employee list. You may not have access rights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this employee?")) return;
    try {
      await api.delete(`/employees/${id}`);
      loadEmployees();
    } catch (err) {
      console.error(err);
      setError("Unable to delete employee.");
    }
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const getInitialColor = (name) => {
    const colors = ["var(--indigo-500)", "var(--emerald-500)", "var(--amber-500)", "var(--rose-500)", "var(--sky-500)"];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const filteredEmployees = employees.filter(emp =>
    !searchQuery ||
    emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Employee Directory</h2>
          <p>View, modify, and delete corporate staff profiles.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/employees/new")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Employee
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      {/* Search Bar */}
      <div className="table-card" style={{ padding: "16px 20px", marginBottom: "16px", marginTop: 0 }}>
        <div className="form-row" style={{ marginBottom: 0 }}>
          <input
            type="text"
            placeholder="Search by name, email, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ marginBottom: 0 }}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading-container">Loading employee records...</div>
      ) : filteredEmployees.length === 0 ? (
        <div className="table-card" style={{ padding: "48px", textAlign: "center", color: "var(--slate-600)" }}>
          {searchQuery ? "No employees match your search." : "No employee records found."}
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Skills</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div style={{
                          width: "34px",
                          height: "34px",
                          borderRadius: "50%",
                          background: `${getInitialColor(employee.name)}18`,
                          border: `1px solid ${getInitialColor(employee.name)}30`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: getInitialColor(employee.name),
                          fontSize: "12px",
                          fontWeight: "700",
                          flexShrink: 0,
                        }}>
                          {getInitials(employee.name)}
                        </div>
                        <span style={{ fontWeight: "600", color: "var(--slate-200)" }}>{employee.name}</span>
                      </div>
                    </td>
                    <td style={{ color: "var(--slate-400)" }}>{employee.email}</td>
                    <td>
                      <span className="badge badge-info">
                        {employee.department_name || "Unassigned"}
                      </span>
                    </td>
                    <td style={{ color: "var(--slate-500)", fontSize: "12px" }}>
                      {employee.skills || "—"}
                    </td>
                    <td>
                      <div className="actions-cell" style={{ justifyContent: "flex-end" }}>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/employees/edit/${employee.id}`)}
                        >
                          Edit
                        </button>
                        <button 
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(employee.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmployeeList;
