import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function RechargeRequestsAdminPage() {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState("pending");
  const [references, setReferences] = useState({});
  const [verified, setVerified] = useState({});
  const [reasons, setReasons] = useState({});
  const [savingId, setSavingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    api.get("/admin/recharges", { params: status ? { status } : {} })
      .then(({ data }) => setRequests(data.data.requests))
      .catch((error) => setMessage(error.response?.data?.error?.message || "Impossible de charger les demandes"))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => { load(); }, [load]);

  const approve = async (requestId) => {
    setSavingId(requestId);
    setMessage("");
    try {
      await api.patch(`/admin/recharges/${requestId}/approve`, {
        paymentVerified: verified[requestId] === true,
        paymentReference: references[requestId] || "",
      });
      setMessage("Paiement confirmé et wallet crédité.");
      load();
    } catch (error) {
      setMessage(error.response?.data?.error?.message || "Impossible d’approuver la demande");
    } finally {
      setSavingId("");
    }
  };

  const reject = async (requestId) => {
    setSavingId(requestId);
    setMessage("");
    try {
      await api.patch(`/admin/recharges/${requestId}/reject`, { reason: reasons[requestId] || "" });
      setMessage("Demande refusée.");
      load();
    } catch (error) {
      setMessage(error.response?.data?.error?.message || "Impossible de refuser la demande");
    } finally {
      setSavingId("");
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div><div className="fx-page-title">Demandes de recharge</div><div className="fx-page-subtitle">Vérifiez le paiement avant de créditer un wallet restaurant</div></div>
        <select className="fx-input" style={{ width: 190 }} value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="pending">En attente</option><option value="processing">En traitement</option><option value="approved">Approuvées</option><option value="rejected">Refusées</option><option value="">Toutes</option>
        </select>
      </div>
      {message && <div role="status" style={{ marginBottom: 16, padding: 12, borderRadius: 8, background: message.includes("Impossible") || message.includes("obligatoire") ? "var(--danger-bg)" : "var(--success-bg)" }}>{message}</div>}
      {loading ? <div style={{ padding: 40 }}>Chargement...</div> : requests.length === 0 ? <div className="fx-card" style={{ textAlign: "center", padding: 48 }}>Aucune demande dans ce statut</div> : (
        <div style={{ display: "grid", gap: 16 }}>
          {requests.map((request) => (
            <section className="fx-card" key={request._id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <h3>{request.restaurant?.name || "Restaurant"} · {request.amount.toFixed(3)} DT</h3>
                  <p style={{ marginTop: 6 }}>{request.owner?.firstName} {request.owner?.lastName} · {request.owner?.email}</p>
                  <small>Demandée le {new Date(request.createdAt).toLocaleString("fr-FR")} · Statut : {request.status}</small>
                  {request.note && <p style={{ marginTop: 8 }}>Note : {request.note}</p>}
                  {request.paymentReference && <p style={{ marginTop: 8 }}>Référence : {request.paymentReference}</p>}
                  {request.rejectionReason && <p style={{ marginTop: 8 }}>Motif du refus : {request.rejectionReason}</p>}
                  {request.paymentVerifiedBy && <small style={{ display: "block", marginTop: 6 }}>Paiement vérifié par {request.paymentVerifiedBy.firstName} {request.paymentVerifiedBy.lastName}</small>}
                </div>
              </div>
              {["pending", "processing"].includes(request.status) && (
                <div style={{ marginTop: 20, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 12 }}>
                    <div><label className="form-label">Référence du paiement reçu</label><input className="fx-input" required minLength={3} maxLength={120} value={references[request._id] ?? request.paymentReference ?? ""} onChange={(event) => setReferences({ ...references, [request._id]: event.target.value })} /></div>
                    <div><label className="form-label">Motif de refus (si refus)</label><input className="fx-input" minLength={3} maxLength={500} value={reasons[request._id] || ""} onChange={(event) => setReasons({ ...reasons, [request._id]: event.target.value })} /></div>
                  </div>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 16 }}>
                    <input type="checkbox" checked={verified[request._id] === true} onChange={(event) => setVerified({ ...verified, [request._id]: event.target.checked })} />
                    <span>Je confirme avoir vérifié que le paiement a bien été reçu. L’approbation créditera immédiatement le wallet.</span>
                  </label>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} disabled={savingId === request._id || !verified[request._id] || (references[request._id] ?? request.paymentReference ?? "").trim().length < 3} onClick={() => approve(request._id)}>
                      {savingId === request._id ? "Traitement..." : request.status === "processing" ? "Reprendre le crédit" : "Confirmer le paiement et créditer"}
                    </button>
                    {request.status === "pending" && <button className="fx-btn fx-btn-danger" style={{ borderRadius: 50 }} disabled={savingId === request._id || (reasons[request._id] || "").trim().length < 3} onClick={() => reject(request._id)}>
                      Refuser la demande
                    </button>}
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
