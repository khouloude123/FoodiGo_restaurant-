import { useEffect, useState } from "react";
import api from "../api/axios";

export default function WalletPage() {
  const [wallets, setWallets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/owner/wallet"),
      api.get("/owner/wallet/transactions"),
    ]).then(([wRes, tRes]) => {
      setWallets(wRes.data.data.wallets);
      setTransactions(tRes.data.data.transactions);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Wallet</div>
          <div className="fx-page-subtitle">Votre portefeuille et transactions</div>
        </div>
      </div>

      {/* Cartes de solde */}
      <div className="fx-grid-4">
        {wallets.map((w) => (
          <div key={w._id} className="fx-card" style={{ background: "var(--primary-500)", color: "white", border: "none" }}>
            <div style={{ fontSize: 13, opacity: 0.9, textTransform: "uppercase" }}>{w.restaurant?.name}</div>
            <div style={{ fontSize: 36, fontWeight: 800, marginTop: 8, fontFamily: "'Playfair Display', serif" }}>{w.balance.toFixed(0)} DT</div>
            <div style={{ fontSize: 12, opacity: 0.8, marginTop: 8 }}>Total gagné : {w.totalEarned} DT</div>
          </div>
        ))}
      </div>

      {/* Historique */}
      <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "24px 24px 16px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Historique des transactions</div>
        </div>
        {transactions.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-muted)" }}>Aucune transaction</div>
        ) : (
          <table className="fx-table">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Montant</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {transactions.map((t, idx) => (
                <tr key={idx}>
                  <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{new Date(t.createdAt).toLocaleString("fr-FR")}</td>
                  <td>{t.description}</td>
                  <td style={{ fontWeight: 700, color: t.type === "credit" ? "var(--success)" : "var(--danger)" }}>
                    {t.type === "credit" ? "+" : "-"}{t.amount} DT
                  </td>
                  <td><span className={`fx-badge fx-badge-${t.status === "completed" ? "delivered" : "pending"}`}>{t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}