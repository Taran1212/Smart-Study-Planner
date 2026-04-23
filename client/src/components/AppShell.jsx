import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AppShell = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-mark">
            <div className="brand-icon">SP</div>
            <span>Study Orbit</span>
          </div>

          <nav className="sidebar-nav">
            <NavLink className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`} to="/">
              Dashboard
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
              to="/subjects"
            >
              Subjects
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
              to="/tasks"
            >
              Tasks
            </NavLink>
            <NavLink
              className={({ isActive }) => `nav-item ${isActive ? "nav-item-active" : ""}`}
              to="/social"
            >
              Social
              {user?.friendRequests?.length > 0 && (
                <span className="notif-badge">{user.friendRequests.length}</span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="profile-pill">
            <div className="profile-avatar">{user?.name?.[0] || "U"}</div>
            <span>{user?.name}</span>
          </div>
          <button className="nav-item nav-logout" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar topbar-glass">
          <div>
            <p className="eyebrow">Smart Study Planner</p>
            <h1>{title}</h1>
            {subtitle ? <p className="muted">{subtitle}</p> : null}
          </div>
          <div className="topbar-actions">{actions}</div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
};

export default AppShell;
