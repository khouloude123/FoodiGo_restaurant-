import { useEffect, useState } from "react";
import api from "../api/axios";

export default function WalletAdminPage() {
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/wallets").then((res) => setWallets(res.data.data.wallets)).catch(() => setWallets([])).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Wallets des restaurants</div>
          <div className="fx-page-subtitle">Vue globale des portefeuilles</div>
        </div>
      </div>
      {wallets.length === 0 ? (
        <div className="fx-card" style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>💳</div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>Aucun wallet</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
          {wallets.map((w) => (
            <div key={w._id} className="fx-card" style={{ background: "var(--primary-500)", color: "white", border: "none" }}>
              <div style={{ fontSize: 13, opacity: 0.9, textTransform: "uppercase" }}>{w.restaurant?.name || "Restaurant inconnu"}</div>
              <div style={{ fontSize: 36, fontWeight: 800, marginTop: 8, fontFamily: "'Playfair Display', serif" }}>{w.balance.toFixed(0)} DT</div>
              <div style={{ fontSize: 12, opacity: 0.8, marginTop: 8 }}>Total gagné : {w.totalEarned} DT</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
