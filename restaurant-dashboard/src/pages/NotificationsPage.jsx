import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.data.notifications);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Impossible de charger les notifications");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadId = window.setTimeout(() => { void load(true); }, 0);
    const intervalId = window.setInterval(() => { void load(); }, 30000);
    return () => {
      window.clearTimeout(initialLoadId);
      window.clearInterval(intervalId);
    };
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Impossible de marquer la notification comme lue");
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Impossible de marquer les notifications comme lues");
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div><div className="fx-page-title">Notifications</div><div className="fx-page-subtitle">Commandes et mises à jour de votre restaurant</div></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="fx-btn fx-btn-ghost" onClick={() => load(true)} disabled={loading}>Actualiser</button>
          <button className="fx-btn fx-btn-ghost" onClick={markAllRead}>Tout marquer comme lu</button>
        </div>
      </div>
      {error && <div className="fx-card" style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</div>}
      {loading ? <div style={{ padding: 40 }}>Chargement...</div> : notifications.length === 0 ? <div className="fx-card" style={{ textAlign: "center", padding: 40 }}>Aucune notification</div> :
        <div style={{ display: "grid", gap: 12 }}>{notifications.map((item) => (
          <article key={item._id} className="fx-card" style={{ borderLeft: item.isRead ? "4px solid var(--border)" : "4px solid var(--primary-500)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
              <div><strong>{item.title}</strong><p style={{ marginTop: 8 }}>{item.message}</p><small>{new Date(item.createdAt).toLocaleString("fr-FR")}</small></div>
              {!item.isRead && <button className="fx-btn fx-btn-ghost fx-btn-sm" onClick={() => markRead(item._id)}>Marquer comme lu</button>}
            </div>
          </article>
        ))}</div>
      }
    </div>
  );
}
