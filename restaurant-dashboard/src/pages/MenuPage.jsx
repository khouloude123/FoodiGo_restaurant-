import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import EditProductModal from "../components/EditProductModal";
import "./MenuPage.css";

export default function MenuPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [restoId, setRestoId] = useState("");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  // États pour les formulaires et la recherche
  const [searchQuery, setSearchQuery] = useState("");
  const [showCatForm, setShowCatForm] = useState(false);
  const [catName, setCatName] = useState("");
  const [showProdForm, setShowProdForm] = useState(false);
  const [prodForm, setProdForm] = useState({ name: "", description: "", price: "", category: "" });
  const [prodImage, setProdImage] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [activeCategory, setActiveCategory] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/owner/restaurants")
      .then((res) => {
        if (!active) return;
        const restos = res.data.data.restaurants || [];
        setRestaurants(restos);
        setRestoId((current) =>
          restos.some((resto) => resto._id === current)
            ? current
            : restos[0]?._id || ""
        );
      })
      .catch((err) => {
        if (!active) return;
        setMsg("❌ " + (err.response?.data?.error?.message || err.message));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadData = useCallback(() => {
    if (!restoId) {
      setCategories([]);
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([
      api.get(`/owner/restaurants/${restoId}/categories`),
      api.get(`/owner/restaurants/${restoId}/products`),
    ])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.data.data.categories);
        setProducts(prodRes.data.data.products);
      })
      .catch((err) => {
        setCategories([]);
        setProducts([]);
        setMsg("❌ " + (err.response?.data?.error?.message || err.message));
      })
      .finally(() => setLoading(false));
  }, [restoId]);

  useEffect(() => { loadData(); }, [loadData]);

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/owner/restaurants/${restoId}/categories`, { name: catName });
      setCatName(""); setShowCatForm(false); setMsg("✅ Catégorie créée"); loadData();
      setTimeout(() => setMsg(null), 2000);
    } catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Supprimer cette catégorie ?")) return;
    try {
      await api.delete(`/owner/categories/${id}`);
      if (activeCategory === id) setActiveCategory("");
      setMsg("✅ Catégorie supprimée"); loadData();
      setTimeout(() => setMsg(null), 2000);
    } catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  const createProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append("name", prodForm.name);
      formData.append("description", prodForm.description);
      formData.append("price", Number(prodForm.price));
      formData.append("category", prodForm.category);
      if (prodImage) formData.append("image", prodImage);

      await api.post(`/owner/restaurants/${restoId}/products`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      setProdForm({ name: "", description: "", price: "", category: "" });
      setProdImage(null); setShowProdForm(false); setMsg("✅ Produit créé"); loadData();
      setTimeout(() => setMsg(null), 2000);
    } catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  const toggleAvailability = async (id) => {
    try { await api.patch(`/owner/products/${id}/availability`); loadData(); }
    catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Supprimer ce produit ?")) return;
    try {
      await api.delete(`/owner/products/${id}`);
      setMsg("✅ Produit supprimé"); loadData();
      setTimeout(() => setMsg(null), 2000);
    } catch (err) { setMsg("❌ " + (err.response?.data?.error?.message || err.message)); }
  };

  // Filtrer les produits
  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = activeCategory ? p.category?._id === activeCategory || p.category === activeCategory : true;
    return matchSearch && matchCategory;
  });

  if (loading && categories.length === 0) {
    return <div style={{ padding: 40 }}>Chargement du menu...</div>;
  }

  if (!restoId) {
    return (
      <div style={{ padding: 40 }}>
        <div className="fx-card" style={{ textAlign: "center", padding: 40 }}>
          <div style={{ fontSize: 38, marginBottom: 12 }}>🏪</div>
          <div className="fx-page-title">Aucun restaurant associé</div>
          <p>Demandez à l’administrateur d’associer ce compte à un restaurant.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* En-tête avec titre et selecteur */}
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Menu</div>
          <div className="fx-page-subtitle">Gérez vos catégories et produits</div>
        </div>
        {restaurants.length > 1 && (
          <select className="fx-input" style={{ width: "auto", borderRadius: 20 }} value={restoId} onChange={(e) => setRestoId(e.target.value)}>
            {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
        )}
      </div>

      {msg && <div style={{ padding: 12, background: msg.startsWith("✅") ? "var(--success-bg)" : "var(--danger-bg)", color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)", borderRadius: 8, marginBottom: 16, fontWeight: 600 }}>{msg}</div>}

      {/* Barre de recherche */}
      <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ position: "relative", width: "100%", maxWidth: 400 }}>
          <span style={{ position: "absolute", left: 16, top: 14, color: "var(--text-muted)" }}>🔍</span>
          <input 
            className="fx-input" 
            style={{ paddingLeft: 40, borderRadius: 50 }} 
            placeholder="Rechercher un plat..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* SECTION CATÉGORIES EN PILLS (Arrondis) */}
      <div className="fx-filters" style={{ marginBottom: 32 }}>
        <button 
          className={`fx-filter-pill ${!activeCategory ? "active" : ""}`} 
          onClick={() => setActiveCategory("")}
        >
          Tout
        </button>
        {categories.map((c) => (
          <div
            key={c._id}
            className={`menu-category-filter${activeCategory === c._id ? " active" : ""}`}
          >
            <button
              type="button"
              className="menu-category-select"
              onClick={() => setActiveCategory(c._id)}
            >
              {c.name}
            </button>
            <button
              type="button"
              className="menu-category-delete"
              aria-label={`Supprimer la catégorie ${c.name}`}
              title={`Supprimer ${c.name}`}
              onClick={() => deleteCategory(c._id)}
            >
              ×
            </button>
          </div>
        ))}
        <button className="fx-filter-pill" onClick={() => setShowCatForm(!showCatForm)} style={{ borderStyle: "dashed" }}>
          + Catégorie
        </button>
      </div>

      {showCatForm && (
        <form onSubmit={createCategory} style={{ display: "flex", gap: 12, marginBottom: 24, background: "white", padding: 16, borderRadius: 16 }}>
          <input className="fx-input" style={{ borderRadius: 20 }} placeholder="Nom de la catégorie" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <button type="submit" className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }}>Créer</button>
        </form>
      )}

      {/* SECTION PRODUITS */}
      <div className="fx-card" style={{ background: "transparent", boxShadow: "none", padding: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'Playfair Display', serif" }}>Plats ({filteredProducts.length})</div>
          <button className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }} onClick={() => setShowProdForm(!showProdForm)} disabled={categories.length === 0}>+ Nouveau plat</button>
        </div>

        {showProdForm && (
          <form onSubmit={createProduct} style={{ background: "white", padding: 24, borderRadius: 20, marginBottom: 32, boxShadow: "var(--shadow-sm)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div><label className="form-label">Nom</label><input required className="fx-input" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} /></div>
              <div><label className="form-label">Prix</label><input type="number" required className="fx-input" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} /></div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="form-label" htmlFor="new-product-description">Description</label>
                <textarea
                  id="new-product-description"
                  className="fx-input"
                  rows={3}
                  placeholder="Décrivez le plat, ses ingrédients ou sa préparation..."
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Catégorie</label>
                <select required className="fx-input" value={prodForm.category} onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}>
                  <option value="">-- Choisir --</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="form-label">Image</label><input type="file" accept="image/*" className="fx-input" style={{ paddingTop: 9 }} onChange={(e) => setProdImage(e.target.files[0])} /></div>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button type="submit" className="fx-btn fx-btn-primary" style={{ borderRadius: 50 }}>Créer</button>
              <button type="button" className="fx-btn fx-btn-ghost" style={{ borderRadius: 50 }} onClick={() => setShowProdForm(false)}>Annuler</button>
            </div>
          </form>
        )}

        {/* Grille de produits */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
          {filteredProducts.map((p) => (
            <div key={p._id} style={{ background: "white", borderRadius: 20, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 4px 15px rgba(0,0,0,0.03)", opacity: p.isAvailable ? 1 : 0.6 }}>
              {/* Image sans marges, qui prend tout le haut de la carte */}
              <div style={{ position: "relative", height: 200 }}>
                {p.image ? (
                  <img src={p.image.startsWith('http') ? p.image : `http://localhost:5000${p.image}`} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <div style={{ width: "100%", height: "100%", background: "#f0f0f0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>🍽️</div>
                )}
                {/* Badge prix en haut à droite */}
                <div style={{ position: "absolute", top: 12, right: 12, background: "white", padding: "6px 12px", borderRadius: 20, fontWeight: 700, fontSize: 13, boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}>
                  {p.price} DT
                </div>
              </div>
              
              <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, fontFamily: "'Playfair Display', serif" }}>{p.name}</div>
                <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 16 }}>{p.description || "Aucune description"}</div>
                
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
                  <button className="fx-btn fx-btn-ghost" style={{ padding: "6px 12px", fontSize: 12, borderRadius: 20 }} onClick={() => setEditingProduct(p)}>Modifier</button>
                  <button className="fx-btn fx-btn-ghost" style={{ padding: "6px 12px", fontSize: 12, borderRadius: 20 }} onClick={() => toggleAvailability(p._id)}>
                    {p.isAvailable ? "Suspendre" : "Activer"}
                  </button>
                  <button className="fx-btn fx-btn-danger" style={{ padding: "6px 12px", fontSize: 12, borderRadius: 20 }} onClick={() => deleteProduct(p._id)}>Supprimer</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingProduct && (
        <EditProductModal 
          product={editingProduct} 
          categories={categories} 
          onClose={() => setEditingProduct(null)} 
          onSuccess={loadData} 
        />
      )}
    </div>
  );
}