import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Dashboard", icon: "📊", end: true },
  { to: "/menu", label: "Menu", icon: "🍽️" },
  { to: "/orders", label: "Commandes", icon: "📦" },
  { to: "/wallet", label: "Wallet", icon: "💳" },
  { to: "/promotions", label: "Promotions", icon: "🎁" },
  { to: "/reviews", label: "Avis", icon: "⭐" },
  { to: "/notifications", label: "Notifications", icon: "🔔" },
  { to: "/profile", label: "Profil", icon: "⚙️" },
];

export default function Sidebar({ isOpen = false, onNavigate }) {
  return (
    <aside className={`sidebar${isOpen ? " is-open" : ""}`}>
      <div className="sidebar-logo">
        <span className="sidebar-logo-mark" aria-hidden="true">🍽️</span>
        <span>
          <span className="sidebar-logo-text">FoodiGo</span>
          <span className="sidebar-logo-caption">Espace restaurateur</span>
        </span>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Gestion</div>
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) => "sidebar-link" + (isActive ? " active" : "")}
          >
            <span className="sidebar-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">FoodiGo · Espace restaurant</div>
    </aside>
  );
}
