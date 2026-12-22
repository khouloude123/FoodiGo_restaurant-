import { useEffect, useState } from "react";
import api from "../api/axios";

export default function CommissionsAdminPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/admin/commissions", { params: { page } })
      .then((response) => active && setData(response.data.data))
      .catch((err) => active && setError(err.response?.data?.error?.message || "Impossible de charger les commissions"));
    return () => { active = false; };
  }, [page]);

  return (
    <div>
      <div className="fx-page-head"><div><div className="fx-page-title">Commissions</div><div className="fx-page-subtitle">Commissions enregistrées après livraison et paiement confirmé</div></div></div>
      {error && <div className="fx-card" style={{ color: "var(--danger)" }}>{error}</div>}
      {!data ? <div style={{ padding: 40 }}>Chargement...</div> : <>
        <div className="fx-grid-4">
          <div className="fx-stat"><div className="fx-stat-icon">📈</div><div><div className="fx-stat-value">{data.summary.totalCommission.toFixed(3)} DT</div><div className="fx-stat-label">Commissions cumulées</div></div></div>
          <div className="fx-stat"><div className="fx-stat-icon">🏪</div><div><div className="fx-stat-value">{data.summary.restaurantEarnings.toFixed(3)} DT</div><div className="fx-stat-label">Revenus restaurants</div></div></div>
          <div className="fx-stat"><div className="fx-stat-icon">📦</div><div><div className="fx-stat-value">{data.summary.settledOrders}</div><div className="fx-stat-label">Commandes réglées</div></div></div>
        </div>
        <div className="fx-card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="fx-table"><thead><tr><th>Commande</th><th>Restaurant</th><th>Base HT</th><th>Taux</th><th>Commission</th><th>Net restaurant</th><th>Date</th></tr></thead>
            <tbody>{data.commissions.map((entry) => <tr key={entry._id}>
              <td>{entry.order?.orderNumber || "—"}</td><td>{entry.restaurant?.name || "—"}</td><td>{entry.grossSubtotal.toFixed(3)} DT</td>
              <td>{entry.rate}%</td><td>{entry.amount.toFixed(3)} DT</td><td>{entry.restaurantEarnings.toFixed(3)} DT</td>
              <td>{new Date(entry.settledAt).toLocaleDateString("fr-FR")}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {data.pagination.pages > 1 && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 16 }}>
          <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Précédent</button>
          <span>Page {data.pagination.page} / {data.pagination.pages}</span>
          <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page >= data.pagination.pages} onClick={() => setPage((current) => current + 1)}>Suivant</button>
        </div>}
      </>}
    </div>
  );
}
