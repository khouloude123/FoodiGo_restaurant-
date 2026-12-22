import { useEffect, useState } from "react";
import api from "../api/axios";

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    code: "", description: "", discountType: "percentage", discountValue: 10,
    minOrderAmount: 0, endDate: ""
  });

  const load = () => {
    api.get("/owner/promotions").then((res) => setPromotions(res.data.data.promotions)).catch(() => setPromotions([])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    try {
      const restaurants = await api.get("/owner/restaurants");
      const restoId = restaurants.data.data.restaurants[0]._id;
      await api.post("/owner/promotions", { ...form, restaurantId: restoId });
      setMsg("✅ Promotion créée");
      setShowForm(false);
      setForm({ code: "", description: "", discountType: "percentage", discountValue: 10, minOrderAmount: 0, endDate: "" });
      load();
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Supprimer cette promotion ?")) return;
    await api.delete(`/owner/promotions/${id}`);
    load();
  };

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Promotions</div>
          <div className="fx-page-subtitle">Gérez vos codes promo</div>
        </div>
        <button className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} onClick={() => setShowForm(!showForm)}>
          + Nouvelle promotion
        </button>
      </div>

      {msg && <div style={{ padding: 12, background: msg.startsWith("✅") ? "var(--success-bg)" : "var(--danger-bg)", color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)", borderRadius: 8, marginBottom: 16, fontWeight: 600 }}>{msg}</div>}

      {showForm && (
        <form onSubmit={create} style={{ background: "white", padding: 24, borderRadius: 20, marginBottom: 32, boxShadow: "var(--shadow-sm)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div><label className="form-label">Code promo</label><input className="fx-input" required placeholder="PIZZA10" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
            <div>
              <label className="form-label">Type</label>
              <select className="fx-input" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                <option value="percentage">Pourcentage (%)</option>
                <option value="fixed">Montant fixe (DT)</option>
              </select>
            </div>
            <div><label className="form-label">Valeur</label><input type="number" required className="fx-input" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} /></div>
            <div><label className="form-label">Montant min. (DT)</label><input type="number" className="fx-input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })} /></div>
            <div><label className="form-label">Date de fin</label><input type="date" required className="fx-input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button type="submit" className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }}>Créer</button>
            <button type="button" className="fx-btn fx-btn-ghost" style={{ borderRadius: 50 }} onClick={() => setShowForm(false)}>Annuler</button>
          </div>
        </form>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
        {promotions.map((p) => (
          <div key={p._id} className="fx-card">
            <div style={{ fontSize: 24, fontWeight: 800, color: "var(--primary-500)", fontFamily: "'Playfair Display', serif" }}>{p.code}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4, marginBottom: 16 }}>{p.description || "Aucune description"}</div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{p.discountType === "percentage" ? `-${p.discountValue}%` : `-${p.discountValue} DT`}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 16 }}>Jusqu'au {new Date(p.endDate).toLocaleDateString("fr-FR")}</div>
            <button className="fx-btn fx-btn-danger" style={{ borderRadius: 50, padding: "6px 12px", fontSize: 12 }} onClick={() => remove(p._id)}>Supprimer</button>
          </div>
        ))}
      </div>
    </div>
  );
}
