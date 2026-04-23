import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const defaultForms = {
  login: { email: "", password: "" },
  signup: { name: "", username: "", email: "", password: "", dailyAvailableHours: 2 }
};

const AuthPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { authenticate } = useAuth();
  const mode = location.pathname === "/signup" ? "signup" : "login";
  const [formData, setFormData] = useState(defaultForms[mode]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFormData(defaultForms[mode]);
    setError("");
  }, [mode]);

  const handleChange = (event) => {
    setFormData((current) => ({
      ...current,
      [event.target.name]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await authenticate(mode, formData);
      navigate("/");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <div>
          <p className="eyebrow">Smart Study Planner</p>
          <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="muted">
            Plan topics, generate day-wise tasks, and track progress without clutter.
          </p>
        </div>

        <form className="stack" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <>
              <label>
                Name
                <input
                  name="name"
                  placeholder="Enter your name"
                  value={formData.name || ""}
                  onChange={handleChange}
                />
              </label>
              <label>
                Username
                <input
                  name="username"
                  placeholder="Choose a username"
                  value={formData.username || ""}
                  onChange={handleChange}
                />
              </label>
              <label>
                Daily study time
                <input
                  name="dailyAvailableHours"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={formData.dailyAvailableHours || 2}
                  onChange={handleChange}
                />
              </label>
            </>
          )}

          <label>
            Email
            <input
              name="email"
              type="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
            />
          </label>

          {error ? <p className="error-text">{error}</p> : null}

          <button className="btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Please wait..." : mode === "login" ? "Login" : "Signup"}
          </button>
        </form>

        <p className="muted">
          {mode === "login" ? "Need an account?" : "Already have an account?"}{" "}
          <Link to={mode === "login" ? "/signup" : "/login"}>
            {mode === "login" ? "Sign up" : "Login"}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AuthPage;
