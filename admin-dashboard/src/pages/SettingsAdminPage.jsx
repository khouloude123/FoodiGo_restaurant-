import { useEffect, useState } from "react";
import api from "../api/axios";

export default function SettingsAdminPage() {
  const [form, setForm] = useState({ platformName: "", supportEmail: "", commissionRate: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/admin/settings")
      .then(({ data }) => active && setForm({
        platformName: data.data.settings.platformName || "",
        supportEmail: data.data.settings.supportEmail || "",
        commissionRate: data.data.settings.commissionRate ?? 0,
      }))
      .catch((error) => active && setMessage(error.response?.data?.error?.message || "Impossible de charger les paramètres"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const { data } = await api.put("/admin/settings", { ...form, commissionRate: Number(form.commissionRate) });
      setForm({ ...form, commissionRate: data.data.settings.commissionRate });
      setMessage("Paramètres enregistrés");
    } catch (error) {
      setMessage(error.response?.data?.error?.message || "Échec de l’enregistrement");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;
  return (
    <div>
      <div className="fx-page-head"><div><div className="fx-page-title">Paramètres</div><div className="fx-page-subtitle">Configuration de la plateforme</div></div></div>
      <form className="fx-card" onSubmit={save} style={{ maxWidth: 680 }}>
        <div style={{ marginBottom: 16 }}><label className="form-label">Nom de la plateforme</label><input className="fx-input" required value={form.platformName} onChange={(event) => setForm({ ...form, platformName: event.target.value })} /></div>
        <div style={{ marginBottom: 16 }}><label className="form-label">Email de support</label><input className="fx-input" type="email" value={form.supportEmail} onChange={(event) => setForm({ ...form, supportEmail: event.target.value })} /></div>
        <div style={{ marginBottom: 20 }}><label className="form-label">Commission (%)</label><input className="fx-input" type="number" min="0" max="100" step="0.01" required value={form.commissionRate} onChange={(event) => setForm({ ...form, commissionRate: event.target.value })} /><small>Ce taux s’applique aux commandes réglées à partir de maintenant. À 0 %, aucune commission ne sera prélevée. Le taux de chaque commande réglée est conservé dans son historique.</small></div>
        {message && <div role="status" style={{ marginBottom: 16 }}>{message}</div>}
        <button className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</button>
      </form>
    </div>
  );
}
