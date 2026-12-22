import { useEffect, useState } from "react";
import api from "../api/axios";

const DAYS = [
  { key: "monday", label: "Lundi" }, { key: "tuesday", label: "Mardi" }, { key: "wednesday", label: "Mercredi" },
  { key: "thursday", label: "Jeudi" }, { key: "friday", label: "Vendredi" }, { key: "saturday", label: "Samedi" },
  { key: "sunday", label: "Dimanche" },
];

export default function ProfilePage() {
  const [restaurant, setRestaurant] = useState(null);
  const [form, setForm] = useState({});
  const [hours, setHours] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingOpen, setTogglingOpen] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get("/owner/restaurants").then((res) => {
      const list = res.data.data.restaurants;
      if (list.length > 0) {
        const r = list[0];
        setRestaurant(r);
        setForm({
          name: r.name, description: r.description || "", phone: r.phone || "",
          address: { street: r.address?.street || "", city: r.address?.city || "", zip: r.address?.zip || "" },
          deliveryFee: r.deliveryFee || 5,
        });
        const initialHours = DAYS.map(d => {
          const existing = r.openingHours?.find(h => h.day === d.key);
          return existing || { day: d.key, isOpen: true, openTime: "09:00", closeTime: "22:00" };
        });
        setHours(initialHours);
        if (r.logo) setLogoPreview(`http://localhost:5000${r.logo}`);
      }
      setLoading(false);
    });
  }, []);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) { setLogoFile(file); setLogoPreview(URL.createObjectURL(file)); }
  };

  const handleHourChange = (dayKey, field, value) => {
    setHours(hours.map(h => h.day === dayKey ? { ...h, [field]: value } : h));
  };

  const toggleOpen = async () => {
    setTogglingOpen(true);
    setMsg(null);
    try {
      const res = await api.patch(`/owner/restaurants/${restaurant._id}/toggle-open`);
      setRestaurant(res.data.data.restaurant);
      setMsg(res.data.data.restaurant.isOpen
        ? "✅ Restaurant ouvert"
        : "✅ Restaurant fermé");
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    } finally {
      setTogglingOpen(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("phone", form.phone);
      formData.append("deliveryFee", form.deliveryFee);
      formData.append("address[street]", form.address.street);
      formData.append("address[city]", form.address.city);
      formData.append("address[zip]", form.address.zip);
      if (logoFile) formData.append("logo", logoFile);

      const res = await api.put(`/owner/restaurants/${restaurant._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setRestaurant(res.data.data.restaurant);

      await api.put(`/owner/restaurants/${restaurant._id}/hours`, { openingHours: hours });

      setMsg("✅ Profil et horaires mis à jour");
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;
  if (!restaurant) return <div>Aucun restaurant</div>;

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Profil</div>
          <div className="fx-page-subtitle">Gérez les informations et les horaires de votre restaurant</div>
        </div>
        <button
          type="button"
          className={`fx-btn ${restaurant.isOpen ? "fx-btn-danger" : "fx-btn-primary"}`}
          style={{ borderRadius: 50 }}
          onClick={toggleOpen}
          disabled={togglingOpen}
        >
          {togglingOpen ? "Mise à jour..." : restaurant.isOpen ? "Fermer le restaurant" : "Ouvrir le restaurant"}
        </button>
      </div>
      
      {msg && <div style={{ padding: 12, background: msg.startsWith("✅") ? "var(--success-bg)" : "var(--danger-bg)", color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)", borderRadius: 8, marginBottom: 16, fontWeight: 600 }}>{msg}</div>}
      
      <form onSubmit={save}>
        <div className="fx-card" style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 24, fontFamily: "'Playfair Display', serif" }}>🏪 Informations générales</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 32 }}>
            <div>
              <label className="form-label">Logo du restaurant</label>
              <div style={{ border: "2px dashed var(--border)", borderRadius: 16, padding: 24, textAlign: "center", background: "var(--bg-body)" }}>
                {logoPreview ? <img src={logoPreview} alt="Logo" style={{ maxWidth: "100%", maxHeight: 120, borderRadius: 8, objectFit: "contain" }} /> : <div style={{ color: "var(--text-muted)", fontSize: 14 }}>📷 Aucun logo</div>}
                <input type="file" accept="image/*" onChange={handleLogoChange} id="logo-input" hidden />
                <label htmlFor="logo-input" className="fx-btn fx-btn-ghost" style={{ cursor: "pointer", marginTop: 16, width: "100%", justifyContent: "center", borderRadius: 20 }}>Changer le logo</label>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="form-label">Nom</label><input className="fx-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="form-label">Description</label><textarea className="fx-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div><label className="form-label">Téléphone</label><input className="fx-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label className="form-label">Frais livraison (DT)</label><input type="number" min="0" step="0.5" className="fx-input" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) })} /></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 16 }}>
                <div><label className="form-label">Rue</label><input className="fx-input" value={form.address.street} onChange={(e) => setForm({ ...form, address: { ...form.address, street: e.target.value } })} /></div>
                <div><label className="form-label">Ville</label><input className="fx-input" value={form.address.city} onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })} /></div>
                <div><label className="form-label">Code postal</label><input className="fx-input" value={form.address.zip} onChange={(e) => setForm({ ...form, address: { ...form.address, zip: e.target.value } })} /></div>
              </div>
            </div>
          </div>
        </div>

        <div className="fx-card" style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 24, fontFamily: "'Playfair Display', serif" }}>🕒 Horaires d'ouverture</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {hours.map((h) => {
              const day = DAYS.find(d => d.key === h.day);
              return (
                <div key={h.day} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 16px", background: "var(--bg-body)", borderRadius: 12 }}>
                  <div style={{ width: 100, fontWeight: 600 }}>{day?.label}</div>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input type="checkbox" checked={h.isOpen} onChange={(e) => handleHourChange(h.day, "isOpen", e.target.checked)} style={{ width: 18, height: 18 }} />
                    <span style={{ fontSize: 13, color: h.isOpen ? "var(--text-main)" : "var(--text-muted)" }}>{h.isOpen ? "Ouvert" : "Fermé"}</span>
                  </label>
                  {h.isOpen && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
                      <input type="time" className="fx-input" style={{ width: "auto", padding: "6px 10px", borderRadius: 20 }} value={h.openTime} onChange={(e) => handleHourChange(h.day, "openTime", e.target.value)} />
                      <span style={{ color: "var(--text-muted)" }}>à</span>
                      <input type="time" className="fx-input" style={{ width: "auto", padding: "6px 10px", borderRadius: 20 }} value={h.closeTime} onChange={(e) => handleHourChange(h.day, "closeTime", e.target.value)} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <button type="submit" className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} disabled={saving}>
            {saving ? "Enregistrement..." : "💾 Enregistrer les modifications"}
          </button>
        </div>
      </form>
    </div>
  );
}