import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function ClaimsAdminPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [deletingId, setDeletingId] = useState("");

  const load = useCallback(() => {
    api.get("/claims").then((res) => setClaims(res.data.data.claims)).catch(() => setClaims([])).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/claims/${id}`, { status, response: "Traité par l'admin" });
      setMsg("✅ Statut mis à jour");
      setTimeout(() => setMsg(null), 2000);
      load();
    } catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  const deleteClaim = async (claim) => {
    if (!window.confirm(`Supprimer définitivement la réclamation « ${claim.subject} » ?`)) return;
    setDeletingId(claim._id);
    setMsg(null);
    try {
      await api.delete(`/claims/${claim._id}`);
      setClaims((currentClaims) => currentClaims.filter((item) => item._id !== claim._id));
      setMsg("✅ Réclamation supprimée");
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    } finally {
      setDeletingId("");
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Réclamations</div>
          <div className="fx-page-subtitle">Gérez les réclamations des clients</div>
        </div>
      </div>
      {msg && <div className="alert alert-success" style={{ marginBottom: 16, padding: 12, background: "var(--success-bg)", color: "var(--success)", borderRadius: 8 }}>{msg}</div>}
      {loading ? <div style={{ padding: 40 }}>Chargement...</div> : claims.length === 0 ? (
        <div className="fx-card" style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📩</div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>Aucune réclamation</div>
        </div>
      ) : (
        <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
          <table className="fx-table">
            <thead><tr><th>Client</th><th>Sujet</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {claims.map((c) => (
                <tr key={c._id}>
                  <td>{c.client?.firstName} {c.client?.lastName}</td>
                  <td>{c.subject}</td>
                  <td><span className={`fx-badge fx-badge-${c.status === "resolved" ? "delivered" : "pending"}`}>{c.status}</span></td>
                  <td>
                    {c.status !== "resolved" && (
                      <button className="fx-btn fx-btn-sm fx-btn-primary" style={{ borderRadius: 50 }} onClick={() => updateStatus(c._id, "resolved")}>Résoudre</button>
                    )}
                    <button className="fx-btn fx-btn-sm" style={{ borderRadius: 50, marginLeft: 8 }} onClick={() => deleteClaim(c)} disabled={deletingId === c._id}>
                      {deletingId === c._id ? "Suppression..." : "Supprimer"}
                    </button>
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