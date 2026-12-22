import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}` || "R";
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Restaurateur";

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <button
          aria-label="Ouvrir le menu"
          className="topbar-menu-button"
          onClick={onMenuClick}
          type="button"
        >
          ☰
        </button>
        <div className="topbar-heading">
          <h2 className="topbar-title">Espace restaurateur</h2>
          <div className="topbar-kicker">Gérez votre activité FoodiGo</div>
        </div>
      </div>
      <div className="topbar-actions">
        <Link to="/notifications" aria-label="Notifications" className="topbar-notifications">🔔</Link>
        <div className="topbar-avatar" aria-hidden="true">{initials}</div>
        <div className="topbar-user-info">
          <div className="topbar-name">{fullName}</div>
          <div className="topbar-role">Restaurant partenaire</div>
        </div>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" onClick={logout}>
          Déconnexion
        </button>
      </div>
    </header>
  );
}