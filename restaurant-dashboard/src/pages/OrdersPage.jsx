import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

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
  { key: "delivered", label: "Livrees" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingOrderId, setProcessingOrderId] = useState(null);

  const load = useCallback(async (showLoading = true) => {
    const params = filter ? { status: filter } : {};
    if (showLoading) setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/owner/orders", { params });
      setOrders(data.data.orders);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Impossible de charger les commandes");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    let active = true;
    const intervalId = window.setInterval(() => {
      if (active) void load(false);
    }, 30000);
    void load();
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [load]);

  const updateOrderStatus = async (order, action) => {
    if (action === "reject" && !window.confirm(`Refuser la commande ${order.orderNumber} ?`)) {
      return;
    }

    setProcessingOrderId(order._id);
    setError("");
    try {
      await api.patch(`/owner/orders/${order._id}/${action}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Impossible de mettre à jour la commande");
    } finally {
      setProcessingOrderId(null);
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Commandes</div>
          <div className="fx-page-subtitle">Historique de toutes vos commandes</div>
        </div>
      </div>

      {/* Filtres en pills */}
      <div className="fx-filters" style={{ marginBottom: 24 }}>
        {FILTERS.map((f) => (
          <button 
            key={f.key} 
            className={`fx-filter-pill ${filter === f.key ? "active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && orders.length > 0 && (
        <div className="fx-card" role="alert" style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</div>
      )}
      {loading && orders.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center" }}>Chargement...</div>
      ) : error && orders.length === 0 ? (
        <div className="fx-card" role="alert" style={{ color: "var(--danger)" }}>{error}</div>
      ) : orders.length === 0 ? (
        <div className="fx-card" style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📦</div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>Aucune commande</div>
        </div>
      ) : (
        <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
          <table className="fx-table">
            <thead>
              <tr><th>N°</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th>Date</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><code>{o.orderNumber}</code></td>
                  <td>{o.client?.firstName} {o.client?.lastName}</td>
                  <td>{o.items?.length || 0} article(s)</td>
                  <td style={{ fontWeight: 700, color: "var(--primary-500)" }}>{o.total} DT</td>
                  <td><span className={`fx-badge fx-badge-${o.status}`}>{STATUS_LABEL[o.status] || o.status}</span></td>
                  <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{new Date(o.createdAt).toLocaleString("fr-FR")}</td>
                  <td>
                    {o.status === "pending" ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          className="fx-btn fx-btn-primary fx-btn-sm"
                          disabled={processingOrderId !== null}
                          onClick={() => updateOrderStatus(o, "accept")}
                        >
                          {processingOrderId === o._id ? "..." : "Accepter"}
                        </button>
                        <button
                          className="fx-btn fx-btn-ghost fx-btn-sm"
                          disabled={processingOrderId !== null}
                          onClick={() => updateOrderStatus(o, "reject")}
                        >
                          Refuser
                        </button>
                      </div>
                    ) : o.status === "accepted" ? (
                      <button
                        className="fx-btn fx-btn-primary fx-btn-sm"
                        disabled={processingOrderId !== null}
                        onClick={() => updateOrderStatus(o, "preparing")}
                      >
                        {processingOrderId === o._id ? "..." : "Commencer préparation"}
                      </button>
                    ) : o.status === "preparing" ? (
                      <button
                        className="fx-btn fx-btn-primary fx-btn-sm"
                        disabled={processingOrderId !== null}
                        onClick={() => updateOrderStatus(o, "ready")}
                      >
                        {processingOrderId === o._id ? "..." : "Marquer prête"}
                      </button>
                    ) : (
                      <span style={{ color: "var(--text-muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}