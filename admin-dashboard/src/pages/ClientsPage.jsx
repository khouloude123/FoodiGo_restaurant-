import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "active", label: "Actifs" },
  { key: "blocked", label: "Bloques" },
];

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const params = filter ? { status: filter } : {};
    api.get("/admin/clients", { params })
      .then((res) => setClients(res.data.data.clients))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (client) => {
    const nextStatus = client.status === "active" ? "blocked" : "active";
    if (!window.confirm(`Confirmer : ${nextStatus === "blocked" ? "Bloquer" : "Debloquer"} ?`)) return;
    await api.patch(`/admin/clients/${client._id}/status`, { status: nextStatus });
    load();
  };

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Clients</div>
          <div className="fx-page-subtitle">Gérez les clients de la plateforme</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {FILTERS.map((f) => (
          <button key={f.key} className={`fx-btn ${filter === f.key ? "fx-btn-primary" : "fx-btn-ghost"} fx-btn-sm`} onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center" }}>Chargement...</div>
        ) : (
          <table className="fx-table">
            <thead>
              <tr><th>Client</th><th>Email</th><th>Statut</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c._id}>
                  <td style={{ fontWeight: 600 }}>{c.firstName} {c.lastName}</td>
                  <td>{c.email}</td>
                  <td><span className={`fx-badge fx-badge-${c.status === "active" ? "delivered" : "rejected"}`}>{c.status === "active" ? "Actif" : "Bloque"}</span></td>
                  <td>
                    <button className={`fx-btn ${c.status === "active" ? "fx-btn-danger" : "fx-btn-primary"} fx-btn-sm`} onClick={() => toggleStatus(c)}>
                      {c.status === "active" ? "Bloquer" : "Débloquer"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
