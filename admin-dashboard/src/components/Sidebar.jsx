import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Dashboard", icon: "📊", end: true },
  { to: "/clients", label: "Clients", icon: "👥" },
  { to: "/restaurants", label: "Restaurants", icon: "🏪" },
  { to: "/drivers", label: "Livreurs", icon: "🛵" },
  { to: "/orders", label: "Commandes", icon: "📦" },
  { to: "/wallets", label: "Wallets", icon: "💳" },
  { to: "/payments", label: "Paiements", icon: "💰" },
  { to: "/commissions", label: "Commissions", icon: "📈" },
  { to: "/transactions", label: "Transactions", icon: "🧾" },
  { to: "/claims", label: "Réclamations", icon: "📩" },
  { to: "/notifications", label: "Notifications", icon: "🔔" },
  { to: "/settings", label: "Paramètres", icon: "⚙️" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span style={{ fontSize: 26 }}>🍔</span>
        <span className="sidebar-logo-text">FoodiGo</span>
      </div>
      <nav className="sidebar-nav">
        {ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => "sidebar-link" + (isActive ? " active" : "")}>
            <span className="sidebar-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer"><span>v1.0 · Admin</span></div>
    </aside>
  );
}
