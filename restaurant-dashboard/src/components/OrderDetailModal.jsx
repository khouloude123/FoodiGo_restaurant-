import { useEffect, useState } from "react";
import api from "../api/axios";
import "./OrderDetailModal.css";

const STATUS_LABEL = {
  pending: "En attente", accepted: "Acceptee", preparing: "En preparation",
  ready: "Prete", assigned_to_delivery: "Assignee", picked_up: "Recuperee",
  on_the_way: "En route", delivered: "Livree", rejected: "Refusee", cancelled: "Annulee",
};

export default function OrderDetailModal({ orderId, onClose }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/owner/orders/${orderId}`)
      .then((res) => setOrder(res.data.data.order))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card pro-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Premium */}
        <div className="pro-modal-header">
          <div>
            <div className="pro-modal-subtitle">Commande {order.orderNumber}</div>
            <div className="pro-modal-title">
              {order.total.toFixed(2)} DT
              <span className={`fx-badge fx-badge-${order.status}`} style={{ marginLeft: 12, verticalAlign: "middle" }}>
                {STATUS_LABEL[order.status] || order.status}
              </span>
            </div>
          </div>
          <button className="pro-modal-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div className="pro-modal-body">
          {/* Grille d'infos */}
          <div className="pro-modal-grid">
            <div className="pro-info-card">
              <div className="pro-info-icon">👤</div>
              <div>
                <div className="pro-info-label">Client</div>
                <div className="pro-info-value">{order.client?.firstName} {order.client?.lastName}</div>
                <div className="pro-info-muted">📞 {order.client?.phone || '-'}</div>
              </div>
            </div>
            <div className="pro-info-card">
              <div className="pro-info-icon">📍</div>
              <div>
                <div className="pro-info-label">Livraison</div>
                <div className="pro-info-value">{order.deliveryAddress?.street}</div>
                <div className="pro-info-muted">{order.deliveryAddress?.city}</div>
              </div>
            </div>
          </div>

          {/* Articles */}
          <div className="pro-section-title">Articles commandés</div>
          <div className="pro-items-list">
            {order.items.map((it, idx) => (
              <div key={idx} className="pro-item">
                <div className="pro-item-qty">{it.quantity}x</div>
                <div className="pro-item-name">{it.name}</div>
                <div className="pro-item-price">{(it.price * it.quantity).toFixed(2)} DT</div>
              </div>
            ))}
          </div>

          {/* Timeline Pro */}
          <div className="pro-section-title">Suivi de la commande</div>
          <div className="pro-timeline">
            {order.statusHistory.map((h, idx) => (
              <div key={idx} className={`pro-timeline-item ${idx === order.statusHistory.length - 1 ? 'active' : ''}`}>
                <div className="pro-timeline-dot"></div>
                <div className="pro-timeline-content">
                  <div className="pro-timeline-title">{STATUS_LABEL[h.status] || h.status}</div>
                  <div className="pro-timeline-time">{new Date(h.changedAt).toLocaleString("fr-FR")}</div>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
