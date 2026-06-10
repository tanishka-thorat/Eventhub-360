import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

const roles = [
  { value: "employee", label: "Employee", desc: "Standard access" },
  { value: "manager", label: "Manager", desc: "Team management" },
  { value: "hr", label: "HR", desc: "Full HR access" },
  { value: "admin", label: "Admin", desc: "System admin" },
];

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Signup failed.");
        return;
      }

      // Signup successful, redirect to login page
      navigate("/");
    } catch (err) {
      console.error(err);
      setError("Unable to contact server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="login-box">
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginBottom: "24px",
        }}>
          <div style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--indigo-500), var(--indigo-400))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(99, 102, 241, 0.3)",
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--slate-100)", letterSpacing: "-0.3px" }}>EMS Premium</div>
            <div style={{ fontSize: "10px", fontWeight: "500", color: "var(--slate-600)", textTransform: "uppercase", letterSpacing: "1px" }}>Create Account</div>
          </div>
        </div>

        <h2>Get started</h2>
        <h3>Create your account to access the platform</h3>
        
        {error && <p className="error-message">{error}</p>}

        <form onSubmit={handleSignup}>
          <input
            id="signup-name"
            type="text"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            id="signup-email"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            id="signup-password"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* Role Selector Cards */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{
              display: "block",
              fontSize: "12px",
              fontWeight: "600",
              color: "var(--slate-400)",
              textTransform: "uppercase",
              letterSpacing: "0.3px",
              marginBottom: "8px",
            }}>
              Select Role
            </label>
            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}>
              {roles.map((r) => (
                <div
                  key={r.value}
                  onClick={() => setRole(r.value)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: role === r.value
                      ? "1px solid var(--indigo-500)"
                      : "1px solid var(--slate-700)",
                    background: role === r.value
                      ? "rgba(99, 102, 241, 0.08)"
                      : "var(--slate-800)",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div style={{
                    fontSize: "13px",
                    fontWeight: "600",
                    color: role === r.value ? "var(--indigo-400)" : "var(--slate-300)",
                  }}>
                    {r.label}
                  </div>
                  <div style={{
                    fontSize: "10px",
                    color: "var(--slate-600)",
                    marginTop: "2px",
                  }}>
                    {r.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" id="signup-submit" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p>
          Already registered? <Link to="/">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
