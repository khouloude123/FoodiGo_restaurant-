import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div>
        <h2 className="topbar-title">Admin</h2>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <Link to="/notifications" aria-label="Notifications" style={{ fontSize: "20px", textDecoration: "none" }}>🔔</Link>
        <div className="topbar-avatar">{user?.firstName?.[0]}{user?.lastName?.[0]}</div>
        <div className="topbar-user-info">
          <div className="topbar-name" style={{ fontWeight: 700, fontSize: "14px" }}>{user?.firstName} {user?.lastName}</div>
          <div className="topbar-role" style={{ fontSize: "12px", color: "var(--text-muted)" }}>{user?.role}</div>
        </div>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" onClick={logout}>
          Déconnexion
        </button>
      </div>
    </header>
  );
}
