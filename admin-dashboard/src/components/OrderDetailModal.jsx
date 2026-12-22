import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import "./OrderDetailModal.css";

const STATUS_LABEL = {
  pending: "En attente", accepted: "Acceptee", preparing: "En preparation",
  ready: "Prete", assigned_to_delivery: "Assignee", picked_up: "Recuperee",
  on_the_way: "En route", delivered: "Livree", rejected: "Refusee", cancelled: "Annulee",
};

export default function OrderDetailModal({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadOrder = useCallback(() => {
    api.get(`/admin/orders/${orderId}`)
      .then((res) => setOrder(res.data.data.order))
      .catch((err) => setError(err.response?.data?.error?.message || err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  useEffect(() => {
    loadOrder();
    api.get("/admin/drivers").then((res) => setDrivers(res.data.data.drivers)).catch(() => {});
  }, [loadOrder]);

  const assignDriver = async (driverId) => {
    if (!driverId) return;
    try {
      await api.post(`/admin/orders/${orderId}/assign`, { driverId });
      loadOrder(); // Recharger pour voir le statut mis à jour
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 800 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 className="modal-title">Détail de la commande</h2>
            {order && <p style={{ fontSize: 13, color: "var(--gray-500)", marginTop: 4 }}>{order.orderNumber}</p>}
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {loading && !order ? (
          <div className="fx-loading"><span className="fx-spinner" /> Chargement...</div>
        ) : error ? (
          <div className="alert alert-error">{error}</div>
        ) : order ? (
          <div className="detail-layout">
            {/* COLONNE GAUCHE : Infos */}
            <div className="detail-col-left">
              
              {/* Client */}
              <div className="detail-section">
                <div className="detail-section-title">👤 Client</div>
                <div style={{ fontWeight: 700 }}>{order.client?.firstName} {order.client?.lastName}</div>
                <div style={{ fontSize: 13, color: "var(--gray-600)" }}>{order.client?.email}</div>
                {order.client?.phone && <div style={{ fontSize: 13, color: "var(--gray-600)" }}>📞 {order.client?.phone}</div>}
              </div>

              {/* Livraison */}
              <div className="detail-section">
                <div className="detail-section-title">📍 Livraison</div>
                <div style={{ fontSize: 13, color: "var(--gray-700)" }}>
                  {order.deliveryAddress?.street}<br/>
                  {order.deliveryAddress?.city} {order.deliveryAddress?.zip}
                </div>
              </div>

              {/* Restaurant */}
              <div className="detail-section">
                <div className="detail-section-title">🏪 Restaurant</div>
                <div style={{ fontWeight: 700 }}>{order.restaurant?.name}</div>
                <div style={{ fontSize: 13, color: "var(--gray-600)" }}>{order.restaurant?.address?.street}</div>
              </div>

              {/* Livreur actuel */}
              {order.driver && (
                <div className="detail-section">
                  <div className="detail-section-title">🛵 Livreur assigné</div>
                  <div style={{ fontWeight: 700 }}>{order.driver.user?.firstName} {order.driver.user?.lastName}</div>
                  <div style={{ fontSize: 13, color: "var(--gray-600)" }}>📞 {order.driver.user?.phone || '-'}</div>
                </div>
              )}

              {/* Assigner livreur (si ready) */}
              {order.status === "ready" && (
                <div className="detail-section" style={{ background: "var(--orange-50)", border: "1px solid var(--orange-200)" }}>
                  <div className="detail-section-title" style={{ color: "var(--orange-700)" }}>⚠️ Action requise</div>
                  <p style={{ fontSize: 13, marginBottom: 8 }}>Cette commande est prête. Assignez un livreur :</p>
                  <select className="fx-select" style={{ width: "100%", minWidth: 0 }} onChange={(e) => assignDriver(e.target.value)} defaultValue="">
                    <option value="" disabled>Choisir un livreur...</option>
                    {drivers.filter(d => d.status === "active" && d.isAvailable).map(d => (
                      <option key={d._id} value={d._id}>{d.user?.firstName} {d.user?.lastName}</option>
                    ))}
                  </select>
                </div>
              )}

            </div>

            {/* COLONNE DROITE : Articles + Historique */}
            <div className="detail-col-right">
              
              {/* Articles */}
              <div className="detail-section">
                <div className="detail-section-title">🛒 Articles</div>
                <table className="fx-table" style={{ fontSize: 13 }}>
                  <thead><tr><th>Article</th><th style={{ textAlign: "center" }}>Qté</th><th style={{ textAlign: "right" }}>Prix</th></tr></thead>
                  <tbody>
                    {order.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.name}</td>
                        <td style={{ textAlign: "center" }}>× {it.quantity}</td>
                        <td style={{ textAlign: "right" }}>{(it.price * it.quantity).toFixed(2)} DT</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--gray-200)", fontSize: 13 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span>Sous-total</span><span>{order.subtotal} DT</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span>Frais livraison</span><span>{order.deliveryFee} DT</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 16, marginTop: 8 }}>
                    <span>Total</span><span>{order.total} DT</span>
                  </div>
                </div>
              </div>

              {/* Historique */}
              <div className="detail-section">
                <div className="detail-section-title">📜 Historique</div>
                <div className="timeline">
                  {order.statusHistory.map((h, idx) => (
                    <div key={idx} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div style={{ fontWeight: 700, fontSize: 13 }}>
                          <span className={`fx-badge fx-badge-${h.status}`}>{STATUS_LABEL[h.status] || h.status}</span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--gray-500)", marginTop: 4 }}>
                          {new Date(h.changedAt).toLocaleString("fr-FR")}
                        </div>
                        {h.note && <div style={{ fontSize: 12, color: "var(--gray-600)", marginTop: 4, fontStyle: "italic" }}>"{h.note}"</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
