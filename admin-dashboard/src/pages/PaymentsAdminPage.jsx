import { useEffect, useState } from "react";
import api from "../api/axios";

export default function PaymentsAdminPage() {
  const [orders, setOrders] = useState([]);
  const [totals, setTotals] = useState([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/admin/payments", { params: { ...(status ? { status } : {}), page } })
      .then(({ data }) => {
        if (!active) return;
        setOrders(data.data.orders);
        setTotals(data.data.totals);
        setPagination(data.data.pagination);
        setError("");
      })
      .catch((err) => active && setError(err.response?.data?.error?.message || "Impossible de charger les paiements"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [status, page]);

  return (
    <div>
      <div className="fx-page-head">
        <div><div className="fx-page-title">Paiements</div><div className="fx-page-subtitle">Suivi des paiements de commandes</div></div>
        <select className="fx-input" style={{ width: 180 }} value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
          <option value="">Tous les statuts</option><option value="pending">En attente</option><option value="paid">Payé</option><option value="failed">Échoué</option><option value="refunded">Remboursé</option>
        </select>
      </div>
      {error && <div className="fx-card" style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</div>}
      <div className="fx-grid-4">
        {totals.map((item) => <div className="fx-stat" key={item._id}><div className="fx-stat-icon">💳</div><div><div className="fx-stat-value">{item.amount.toFixed(3)} DT</div><div className="fx-stat-label">{item._id} · {item.count} paiements</div></div></div>)}
      </div>
      <div className="fx-card" style={{ padding: 0, overflowX: "auto" }}>
        {loading ? <div style={{ padding: 40 }}>Chargement...</div> : (
          <table className="fx-table">
            <thead><tr><th>Commande</th><th>Client</th><th>Restaurant</th><th>Mode</th><th>Statut paiement</th><th>Montant</th><th>Date</th></tr></thead>
            <tbody>{orders.map((order) => <tr key={order._id}>
              <td>{order.orderNumber}</td><td>{order.client?.firstName} {order.client?.lastName}</td><td>{order.restaurant?.name}</td>
              <td>{order.paymentMethod}</td><td>{order.paymentStatus}</td><td>{order.total.toFixed(3)} DT</td><td>{new Date(order.createdAt).toLocaleDateString("fr-FR")}</td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
      {pagination?.pages > 1 && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 16 }}>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Précédent</button>
        <span>Page {pagination.page} / {pagination.pages}</span>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Suivant</button>
      </div>}
    </div>
  );
}
