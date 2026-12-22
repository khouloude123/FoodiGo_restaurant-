import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import OrderDetailModal from "../components/OrderDetailModal";
import "./OrdersPage.css";

const STATUS_LABEL = {
  pending: "En attente", accepted: "Acceptee", preparing: "En preparation",
  ready: "Prete", assigned_to_delivery: "Assignee", picked_up: "Recuperee",
  on_the_way: "En route", delivered: "Livree", rejected: "Refusee", cancelled: "Annulee",
};

const FILTERS = [
  { key: "", label: "Toutes" },
  { key: "pending", label: "En attente" },
  { key: "accepted", label: "Acceptees" },
  { key: "preparing", label: "En preparation" },
  { key: "ready", label: "Pretes" },
  { key: "assigned_to_delivery", label: "Assignees" },
  { key: "delivered", label: "Livrees" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const loadOrders = useCallback(() => {
    const params = filter ? { status: filter } : {};
    api.get("/admin/orders", { params })
      .then((res) => setOrders(res.data.data.orders))
      .catch((err) => setError(err.response?.data?.error?.message || err.message))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    api.get("/admin/drivers").then((res) => setDrivers(res.data.data.drivers)).catch(() => {});
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const assign = async (orderId, driverId) => {
    if (!driverId) return;
    try {
      await api.post(`/admin/orders/${orderId}/assign`, { driverId });
      setMsg("✅ Livreur assigne");
      setTimeout(() => setMsg(null), 2500);
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message);
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Commandes</div>
          <div className="fx-page-subtitle">Gérez toutes les commandes de la plateforme</div>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {FILTERS.map((f) => (
          <button key={f.key} className={`fx-btn fx-btn-sm ${filter === f.key ? "fx-btn-primary" : "fx-btn-ghost"}`} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="fx-loading"><span className="fx-spinner" /> Chargement...</div>
      ) : orders.length === 0 ? (
        <div className="fx-card">
          <div className="fx-empty">
            <div className="fx-empty-icon">📦</div>
            <div className="fx-empty-title">Aucune commande</div>
            <div className="fx-empty-text">Aucune commande ne correspond à ces critères.</div>
          </div>
        </div>
      ) : (
        <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
          <table className="fx-table">
            <thead>
              <tr>
                <th>N°</th><th>Client</th><th>Restaurant</th><th>Livreur</th>
                <th>Total</th><th>Paiement</th><th>Statut</th><th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><code>{o.orderNumber}</code></td>
                  <td>{o.client?.firstName} {o.client?.lastName}</td>
                  <td>{o.restaurant?.name}</td>
                  <td>
                    {o.driver?.user ? `${o.driver.user.firstName} ${o.driver.user.lastName}` : "-"}
                  </td>
                  <td><strong>{o.total} DT</strong></td>
                  <td><span className={`fx-badge fx-badge-${o.paymentStatus === "paid" ? "delivered" : "pending"}`}>{o.paymentStatus}</span></td>
                  <td><span className={`fx-badge fx-badge-${o.status}`}>{STATUS_LABEL[o.status] || o.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {o.status === "ready" && (
                        <select className="fx-select" style={{ fontSize: 12, padding: "6px 8px", minWidth: 130 }} onChange={(e) => assign(o._id, e.target.value)} defaultValue="">
                          <option value="" disabled>Assigner...</option>
                          {drivers.filter(d => d.status === "active" && d.isAvailable).map(d => <option key={d._id} value={d._id}>{d.user?.firstName}</option>)}
                        </select>
                      )}
                      <button className="fx-btn fx-btn-ghost fx-btn-sm" onClick={() => setSelectedOrderId(o._id)}>
                        Détail
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrderId && (
        <OrderDetailModal orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      )}
    </div>
  );
}
