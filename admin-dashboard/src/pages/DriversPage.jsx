import { useEffect, useState } from "react";
import api from "../api/axios";

export default function DriversPage() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    phone: "",
    cin: "",
    vehicleType: "moto",
    plate: "",
    model: "",
  });

  const load = () => {
    api.get("/admin/drivers").then((res) => setDrivers(res.data.data.drivers)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleStatus = async (driver) => {
    const nextStatus = driver.status === "active" ? "blocked" : "active";
    if (!window.confirm(`Confirmer : ${nextStatus === "blocked" ? "Bloquer" : "Debloquer"} ?`)) return;
    try {
      await api.patch(`/admin/drivers/${driver._id}/status`, { status: nextStatus });
      load();
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    }
  };

  const createDriver = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMsg(null);

    try {
      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        cin: form.cin,
        vehicleType: form.vehicleType,
        vehicleInfo: {
          plate: form.plate,
          model: form.model,
        },
      };
      if (form.password) payload.password = form.password;

      if (editing) {
        await api.put(`/admin/drivers/${editing._id}`, payload);
        setMsg("✅ Livreur modifié");
      } else {
        await api.post("/admin/drivers", payload);
        setMsg("✅ Livreur ajouté");
      }

      setForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        cin: "",
        vehicleType: "moto",
        plate: "",
        model: "",
      });
      setShowForm(false);
      setEditing(null);
      load();
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      phone: "",
      cin: "",
      vehicleType: "moto",
      plate: "",
      model: "",
    });
    setShowForm(true);
  };

  const openEdit = (driver) => {
    setEditing(driver);
    setForm({
      firstName: driver.user?.firstName || "",
      lastName: driver.user?.lastName || "",
      email: driver.user?.email || "",
      password: "",
      phone: driver.user?.phone || "",
      cin: driver.cin || "",
      vehicleType: driver.vehicleType || "moto",
      plate: driver.vehicleInfo?.plate || "",
      model: driver.vehicleInfo?.model || "",
    });
    setShowForm(true);
  };

  const removeDriver = async (driver) => {
    if (!window.confirm(`Supprimer définitivement ${driver.user?.firstName || "ce"} ${driver.user?.lastName || "livreur"} ?`)) return;
    setBusyAction(driver._id);
    setMsg(null);
    try {
      await api.delete(`/admin/drivers/${driver._id}`);
      setMsg("✅ Livreur supprimé");
      load();
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.error?.message || err.message));
    } finally {
      setBusyAction("");
    }
  };

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Livreurs</div>
          <div className="fx-page-subtitle">Gérez vos livreurs</div>
        </div>
        <button className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} onClick={openCreate}>
          + Ajouter un livreur
        </button>
      </div>

      {msg && (
        <div style={{
          marginBottom: 16,
          padding: 12,
          background: msg.startsWith("✅") ? "var(--success-bg)" : "var(--danger-bg)",
          color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)",
          borderRadius: 8,
        }}>
          {msg}
        </div>
      )}

      {showForm && (
        <form onSubmit={createDriver} className="fx-card" style={{ marginBottom: 24 }}>
          <div className="restaurant-form-heading" style={{ marginBottom: 16 }}>
            <div>
              <div className="restaurant-form-title">{editing ? "Modifier le livreur" : "Nouveau livreur"}</div>
              <div className="fx-page-subtitle">
                {editing ? "Mettez à jour les informations du compte." : "Renseignez les informations du nouveau compte."}
              </div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 16 }}>
            <div>
              <label className="form-label">Prénom</label>
              <input className="fx-input" required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Nom</label>
              <input className="fx-input" required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Email</label>
              <input type="email" className="fx-input" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Mot de passe</label>
              <input type="password" className="fx-input" required={!editing} minLength={6} value={form.password} placeholder={editing ? "Laisser vide pour conserver" : ""} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Téléphone</label>
              <input className="fx-input" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </div>
            <div>
              <label className="form-label">CIN</label>
              <input className="fx-input" required value={form.cin} onChange={(event) => setForm({ ...form, cin: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Véhicule</label>
              <select className="fx-input" value={form.vehicleType} onChange={(event) => setForm({ ...form, vehicleType: event.target.value })}>
                <option value="moto">Moto</option>
                <option value="scooter">Scooter</option>
                <option value="bike">Vélo</option>
                <option value="car">Voiture</option>
              </select>
            </div>
            <div>
              <label className="form-label">Plaque / référence</label>
              <input className="fx-input" value={form.plate} onChange={(event) => setForm({ ...form, plate: event.target.value })} />
            </div>
            <div>
              <label className="form-label">Modèle</label>
              <input className="fx-input" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
            <button type="submit" className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} disabled={saving}>
              {saving ? "Enregistrement..." : editing ? "Enregistrer" : "Ajouter"}
            </button>
            <button type="button" className="fx-btn fx-btn-ghost" style={{ borderRadius: 50 }} onClick={() => setShowForm(false)} disabled={saving}>
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="fx-card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center" }}>Chargement...</div>
        ) : (
          <table className="fx-table">
            <thead><tr><th>Nom</th><th>Email</th><th>CIN</th><th>Vehicule</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d._id}>
                  <td style={{ fontWeight: 600 }}>{d.user?.firstName} {d.user?.lastName}</td>
                  <td>{d.user?.email}</td>
                  <td>{d.cin}</td>
                  <td>{d.vehicleType}</td>
                  <td><span className={`fx-badge fx-badge-${d.status === "active" ? "delivered" : "rejected"}`}>{d.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button className="fx-btn fx-btn-primary fx-btn-sm" onClick={() => openEdit(d)}>
                        Modifier
                      </button>
                      <button className={`fx-btn ${d.status === "active" ? "fx-btn-danger" : "fx-btn-primary"} fx-btn-sm`} onClick={() => toggleStatus(d)}>
                        {d.status === "active" ? "Bloquer" : "Débloquer"}
                      </button>
                      <button className="fx-btn fx-btn-danger fx-btn-sm" onClick={() => removeDriver(d)} disabled={busyAction === d._id}>
                        {busyAction === d._id ? "Suppression..." : "Supprimer"}
                      </button>
                    </div>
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
