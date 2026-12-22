import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function NotificationsAdminPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ role: "client", title: "", message: "" });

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

  const sendNotification = async (event) => {
    event.preventDefault();
    setSending(true);
    setSendError("");
    setSendSuccess("");
    try {
      const { data } = await api.post("/admin/notifications", {
        role: form.role,
        title: form.title.trim(),
        message: form.message.trim(),
      });
      setSendSuccess(`Notification envoyée à ${data.data.recipientCount} utilisateur(s).`);
      setForm((current) => ({ ...current, title: "", message: "" }));
    } catch (err) {
      setSendError(err.response?.data?.error?.message || "Impossible d’envoyer la notification");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div><div className="fx-page-title">Notifications</div><div className="fx-page-subtitle">Consultez les alertes et envoyez un message à un groupe d’utilisateurs.</div></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="fx-btn fx-btn-ghost" onClick={() => load(true)} disabled={loading}>Actualiser</button>
          <button className="fx-btn fx-btn-ghost" onClick={markAllRead}>Tout marquer comme lu</button>
        </div>
    
       </div>
      <form className="fx-card" onSubmit={sendNotification} style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, marginBottom: 6 }}>Envoyer une notification</h2>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 18 }}>Elle sera ajoutée à la boîte de notifications des comptes actifs du groupe choisi.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
          <div>
            <label className="form-label" htmlFor="notification-role">Destinataires</label>
            <select id="notification-role" className="fx-input" value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}>
              <option value="client">Clients</option>
              <option value="restaurant_owner">Restaurants</option>
              <option value="delivery_driver">Livreurs</option>
            </select>
          </div>
          <div>
            <label className="form-label" htmlFor="notification-title">Titre</label>
            <input id="notification-title" className="fx-input" required maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label className="form-label" htmlFor="notification-message">Message</label>
            <textarea id="notification-message" className="fx-input" required maxLength={1000} rows={4} value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} />
          </div>
        </div>
        {sendError && <div role="alert" style={{ color: "var(--danger)", marginBottom: 12 }}>{sendError}</div>}
        {sendSuccess && <div role="status" style={{ color: "var(--success)", marginBottom: 12 }}>{sendSuccess}</div>}
        <button className="fx-btn fx-btn-primary" type="submit" disabled={sending}>
          {sending ? "Envoi..." : "Envoyer la notification"}
        </button>
      </form>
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

