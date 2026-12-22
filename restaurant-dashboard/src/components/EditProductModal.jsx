import { useState } from "react";
import api from "../api/axios";

export default function EditProductModal({ product, categories, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: product.name,
    description: product.description || "",
    price: product.price,
    category: product.category?._id || product.category,
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(product.image ? `http://localhost:5000${product.image}` : null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) { setImage(file); setPreview(URL.createObjectURL(file)); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("price", Number(form.price));
      formData.append("category", form.category);
      if (image) formData.append("image", image);

      await api.put(`/owner/products/${product._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="modal-title">Modifier le plat</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ padding: 32 }}>
          {error && <div style={{ padding: 12, background: "var(--danger-bg)", color: "var(--danger)", borderRadius: 8, marginBottom: 16 }}>{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div><label className="form-label">Nom</label><input required className="fx-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="form-label">Prix (DT)</label><input type="number" min="0" step="0.5" required className="fx-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Catégorie</label>
              <select required className="fx-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Description</label>
              <textarea className="fx-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label className="form-label">Image du plat</label>
              {preview && <img src={preview} alt="Apercu" style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 12, marginBottom: 12 }} />}
              <input type="file" accept="image/*" className="fx-input" onChange={handleImageChange} />
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <button type="submit" className="fx-btn fx-btn-primary" disabled={loading}>{loading ? "Enregistrement..." : "Enregistrer"}</button>
              <button type="button" className="fx-btn fx-btn-ghost" onClick={onClose}>Annuler</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
