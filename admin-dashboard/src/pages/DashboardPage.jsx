import { useEffect, useState } from "react";
import api from "../api/axios";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/stats").then((res) => setStats(res.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;
  if (!stats) return null;

  const { counts, revenue, charts } = stats;
  const { last7Days, topRestaurants } = charts;

  const statCards = [
    { label: "Clients", value: counts.clients, icon: "👥", accent: "#f97316", bg: "#fff7ed" },
    { label: "Restaurants", value: counts.restaurants, icon: "🏪", accent: "#3b82f6", bg: "#eff6ff" },
    { label: "Livreurs", value: counts.drivers, icon: "🛵", accent: "#8b5cf6", bg: "#f5f3ff" },
    { label: "Commandes", value: counts.orders, icon: "📦", accent: "#10b981", bg: "#ecfdf5" },
  ];

  const maxRevenue = Math.max(...last7Days.map(d => d.revenue), 1);

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Dashboard</div>
          <div className="fx-page-subtitle">Vue d'ensemble de la plateforme</div>
        </div>
      </div>

      <div className="fx-grid-4">
        {statCards.map((c) => (
          <div key={c.label} className="fx-stat" style={{ "--stat-accent": c.accent, "--stat-bg": c.bg }}>
            <div className="fx-stat-icon">{c.icon}</div>
            <div className="fx-stat-body">
              <div className="fx-stat-value">{c.value}</div>
              <div className="fx-stat-label">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: "linear-gradient(135deg, #ea580c 0%, #9a3412 100%)", color: "white", padding: 32, borderRadius: "var(--radius-lg)", marginBottom: 32, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, opacity: 0.9, textTransform: "uppercase", letterSpacing: 1 }}>Revenus (commandes livrees)</div>
          <div style={{ fontSize: 42, fontWeight: 800, marginTop: 8, letterSpacing: -1 }}>{revenue.toFixed(2)} DT</div>
        </div>
        <div style={{ fontSize: 64, opacity: 0.3 }}>💰</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 24 }}>
        <div className="fx-card">
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>📈 Revenus des 7 derniers jours</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, height: 200, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
            {last7Days.map(d => (
              <div key={d.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--primary-600)" }}>{d.revenue > 0 ? d.revenue : ""}</div>
                <div style={{ width: "100%", maxWidth: 40, height: `${Math.max((d.revenue / maxRevenue) * 100, d.revenue > 0 ? 8 : 2)}%`, background: "linear-gradient(180deg, var(--primary-400), var(--primary-600))", borderRadius: "6px 6px 0 0" }} />
                <div style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center" }}>{new Date(d.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="fx-card">
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>🏪 Top restaurants</div>
          {topRestaurants.map((r, idx) => (
            <div key={r._id} style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{idx + 1}. {r.name}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: "var(--primary-600)" }}>{r.orderCount} cmd</span>
              </div>
              <div style={{ height: 8, background: "var(--bg-body)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: `${(r.orderCount / topRestaurants[0].orderCount) * 100}%`, height: "100%", background: "var(--primary-500)", borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
