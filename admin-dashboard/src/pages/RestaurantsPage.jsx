import { useEffect, useState } from "react";
import api from "../api/axios";
import "./RestaurantsPage.css";

const PAGE_SIZE = 10;
const EMPTY_FORM = {
  name: "",
  description: "",
  phone: "",
  address: { street: "", city: "", zip: "" },
  deliveryFee: 5,
  ownerId: "",
  ownerFirstName: "",
  ownerLastName: "",
  ownerEmail: "",
  ownerPassword: "",
};

const STATUS_LABELS = {
  pending: "En attente",
  active: "Actif",
  inactive: "Inactif",
  blocked: "Bloqué",
};
const STATUS_CARDS = [
  { value: "all", label: "Tous", icon: "🏪", accent: "#8b2332", bg: "#f8e9eb", countKey: "total" },
  { value: "pending", label: "En attente", icon: "⏳", accent: "#f57c00", bg: "#fff8e1", countKey: "pending" },
  { value: "active", label: "Actifs", icon: "✅", accent: "#2e7d32", bg: "#e8f5e9", countKey: "active" },
  { value: "inactive", label: "Inactifs", icon: "⏸️", accent: "#64748b", bg: "#f1f5f9", countKey: "inactive" },
  { value: "blocked", label: "Bloqués", icon: "🚫", accent: "#c62828", bg: "#ffebee", countKey: "blocked" },
];

const assetUrl = (path) => {
  if (!path) return "";
  const apiUrl = new URL(api.defaults.baseURL, window.location.origin);
  return new URL(path, apiUrl.origin).toString();
};

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, active: 0, inactive: 0, blocked: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await api.get("/admin/restaurants", {
          params: {
            search: search.trim() || undefined,
            status: statusFilter === "all" ? undefined : statusFilter,
            page,
            limit: PAGE_SIZE,
          },
          signal: controller.signal,
        });
        setRestaurants(response.data.data.restaurants);
        setSummary(response.data.data.summary || { total: 0, pending: 0, active: 0, inactive: 0, blocked: 0 });
        setPagination(response.data.data.pagination);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.data?.error?.message || "Impossible de charger les restaurants.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search, statusFilter, page, reloadKey]);

  useEffect(() => () => {
    if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);

  const notify = (text, type = "success") => {
    setMessage({ text, type });
  };

  const openCreate = () => {
    setMessage(null);
    setEditing(null);
    setForm({ ...EMPTY_FORM, address: { ...EMPTY_FORM.address } });
    setLogoFile(null);
    setLogoPreview(null);
    setShowForm(true);
  };

  const openEdit = (restaurant) => {
    setMessage(null);
    setEditing(restaurant);
    setForm({
      name: restaurant.name || "",
      description: restaurant.description || "",
      phone: restaurant.phone || "",
      address: {
        street: restaurant.address?.street || "",
        city: restaurant.address?.city || "",
        zip: restaurant.address?.zip || "",
      },
      deliveryFee: restaurant.deliveryFee ?? 5,
      ownerId: restaurant.owner?._id || restaurant.owner || "",
      ownerFirstName: restaurant.owner?.firstName || "",
      ownerLastName: restaurant.owner?.lastName || "",
      ownerEmail: restaurant.owner?.email || "",
      ownerPassword: "",
    });
    setLogoFile(null);
    setLogoPreview(restaurant.logo ? assetUrl(restaurant.logo) : null);
    setShowForm(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("phone", form.phone);
      formData.append("deliveryFee", String(form.deliveryFee));
      formData.append("address", JSON.stringify(form.address));
      if (editing) {
        formData.append("ownerFirstName", form.ownerFirstName);
        formData.append("ownerLastName", form.ownerLastName);
        formData.append("ownerEmail", form.ownerEmail);
        if (form.ownerPassword) formData.append("ownerPassword", form.ownerPassword);
      } else {
        formData.append("ownerFirstName", form.ownerFirstName);
        formData.append("ownerLastName", form.ownerLastName);
        formData.append("ownerEmail", form.ownerEmail);
        formData.append("ownerPassword", form.ownerPassword);
      }
      if (logoFile) formData.append("logo", logoFile);

      if (editing) {
        await api.put(`/admin/restaurants/${editing._id}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
        notify("Restaurant modifié.");
      } else {
        await api.post("/admin/restaurants", formData, { headers: { "Content-Type": "multipart/form-data" } });
        notify("Restaurant créé.");
        setSearch("");
        setStatusFilter("all");
        setPage(1);
      }
      setShowForm(false);
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error.response?.data?.error?.message || error.message || "Impossible d'enregistrer le restaurant.", "error");
    } finally {
      setSaving(false);
    }
  };

  const runRestaurantAction = async (restaurant, action) => {
    const actionDetails = {
      approve: {
        path: "approve",
        message: restaurant.status === "inactive" ? "Restaurant activé." : "Restaurant approuvé.",
        confirm: `${restaurant.status === "inactive" ? "Activer" : "Approuver"} ${restaurant.name} ?`,
      },
      reject: {
        path: "reject",
        message: "Restaurant refusé.",
        confirm: `Refuser ${restaurant.name} ?`,
      },
      block: {
        path: "block",
        message: "Restaurant bloqué.",
        confirm: `Bloquer ${restaurant.name} ?`,
      },
      unblock: {
        path: "unblock",
        message: "Restaurant débloqué.",
      },
    }[action];
    if (actionDetails.confirm && !window.confirm(actionDetails.confirm)) return;

    setBusyAction(`${restaurant._id}:${action}`);
    setMessage(null);
    try {
      await api.patch(`/admin/restaurants/${restaurant._id}/${actionDetails.path}`);
      notify(actionDetails.message);
      if (page > 1 && restaurants.length === 1) setPage((currentPage) => currentPage - 1);
      else setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error.response?.data?.error?.message || error.message || "Action impossible.", "error");
    } finally {
      setBusyAction("");
    }
  };

  const remove = async (restaurant) => {
    if (!window.confirm(`Supprimer ${restaurant.name} ? Cette action est irréversible.`)) return;
    setBusyAction(`${restaurant._id}:delete`);
    setMessage(null);
    try {
      await api.delete(`/admin/restaurants/${restaurant._id}`);
      notify("Restaurant supprimé.");
      if (page > 1 && restaurants.length === 1) setPage((currentPage) => currentPage - 1);
      else setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error.response?.data?.error?.message || error.message || "Impossible de supprimer le restaurant.", "error");
    } finally {
      setBusyAction("");
    }
  };

  const showDetails = async (restaurant) => {
    setSelectedRestaurant(restaurant);
    setDetailLoading(true);
    setDetailError("");
    try {
      const response = await api.get(`/admin/restaurants/${restaurant._id}`);
      setSelectedRestaurant(response.data.data.restaurant);
    } catch (error) {
      setDetailError(error.response?.data?.error?.message || error.message || "Impossible de charger les détails.");
    } finally {
      setDetailLoading(false);
    }
  };

  const badgeClass = (status) => {
    if (status === "active") return "delivered";
    if (status === "blocked" || status === "inactive") return "rejected";
    return "pending";
  };

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const actionIsBusy = (restaurant, action) => busyAction === `${restaurant._id}:${action}`;
  const totalPages = Math.max(1, pagination.pages || 1);

  return (
    <div>
      <div className="fx-page-head restaurant-page-head">
        <div>
          <div className="fx-page-title">Restaurants</div>
          <div className="fx-page-subtitle">Validez les demandes, gérez les comptes et mettez à jour les informations.</div>
        </div>
        <div className="restaurant-header-tools">
          <div className="restaurant-header-field restaurant-header-search">
            <label className="form-label" htmlFor="restaurant-search">Recherche</label>
            <input
              id="restaurant-search"
              className="fx-input"
              type="search"
              placeholder="Nom du restaurant..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="restaurant-header-field">
            <label className="form-label" htmlFor="restaurant-status">Statut</label>
            <select
              id="restaurant-status"
              className="fx-input"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">Tous les statuts</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button className="fx-btn fx-btn-primary restaurant-create-button" style={{ borderRadius: 50 }} onClick={openCreate} disabled={showForm}>
            + Nouveau restaurant
          </button>
        </div>
      </div>

      <div className="restaurant-summary-grid" aria-label="Résumé des restaurants">
        {STATUS_CARDS.map((card) => (
          <button
            key={card.value}
            type="button"
            className={`restaurant-summary-card${statusFilter === card.value ? " selected" : ""}`}
            style={{ "--summary-accent": card.accent, "--summary-bg": card.bg }}
            aria-pressed={statusFilter === card.value}
            onClick={() => {
              setStatusFilter(card.value);
              setPage(1);
            }}
          >
            <span className="restaurant-summary-icon" aria-hidden="true">{card.icon}</span>
            <span className="restaurant-summary-copy">
              <span className="restaurant-summary-count">{summary[card.countKey]}</span>
              <span className="restaurant-summary-label">{card.label}</span>
            </span>
          </button>
        ))}
      </div>

      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          style={{
            padding: 12,
            background: message.type === "success" ? "var(--success-bg)" : "var(--danger-bg)",
            color: message.type === "success" ? "var(--success)" : "var(--danger)",
            borderRadius: 8,
            marginBottom: 16,
            fontWeight: 600,
          }}
        >
          {message.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="fx-card restaurant-form">
          <div className="restaurant-form-heading">
            <div>
              <div className="restaurant-form-title">{editing ? "Modifier le restaurant" : "Nouveau restaurant"}</div>
              <div className="fx-page-subtitle">{editing ? "Mettez à jour les coordonnées et les informations visibles." : "Renseignez les informations principales du restaurant."}</div>
            </div>
            {editing && <span className={`fx-badge fx-badge-${badgeClass(editing.status)}`}>{STATUS_LABELS[editing.status] || editing.status}</span>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
            <div>
              <label className="form-label" htmlFor="restaurant-name">Nom</label>
              <input id="restaurant-name" required className="fx-input" value={form.name} onChange={(event) => updateForm("name", event.target.value)} />
            </div>
            <div>
              <label className="form-label" htmlFor="restaurant-phone">Téléphone</label>
              <input id="restaurant-phone" className="fx-input" value={form.phone} onChange={(event) => updateForm("phone", event.target.value)} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="form-label" htmlFor="restaurant-description">Description</label>
              <textarea id="restaurant-description" className="fx-input" rows={2} value={form.description} onChange={(event) => updateForm("description", event.target.value)} />
            </div>
            <div>
              <label className="form-label" htmlFor="restaurant-street">Rue</label>
              <input id="restaurant-street" required className="fx-input" value={form.address.street} onChange={(event) => updateForm("address", { ...form.address, street: event.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="restaurant-city">Ville</label>
              <input id="restaurant-city" required className="fx-input" value={form.address.city} onChange={(event) => updateForm("address", { ...form.address, city: event.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="restaurant-zip">Code postal</label>
              <input id="restaurant-zip" className="fx-input" value={form.address.zip} onChange={(event) => updateForm("address", { ...form.address, zip: event.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="restaurant-fee">Frais de livraison (DT)</label>
              <input id="restaurant-fee" type="number" min="0" step="0.5" required className="fx-input" value={form.deliveryFee} onChange={(event) => updateForm("deliveryFee", Number(event.target.value))} />
            </div>
            <div style={{ gridColumn: "1 / -1", borderTop: "1px solid var(--border)", paddingTop: 16 }}>
              <div className="restaurant-form-title" style={{ marginBottom: 12 }}>
                Compte restaurateur
              </div>
            </div>
            <div>
              <label className="form-label" htmlFor="owner-first-name">Prénom du propriétaire</label>
              <input id="owner-first-name" required className="fx-input" value={form.ownerFirstName} onChange={(event) => updateForm("ownerFirstName", event.target.value)} />
            </div>
            <div>
              <label className="form-label" htmlFor="owner-last-name">Nom du propriétaire</label>
              <input id="owner-last-name" required className="fx-input" value={form.ownerLastName} onChange={(event) => updateForm("ownerLastName", event.target.value)} />
            </div>
            <div>
              <label className="form-label" htmlFor="owner-email">Adresse email du compte</label>
              <input id="owner-email" type="email" required className="fx-input" value={form.ownerEmail} onChange={(event) => updateForm("ownerEmail", event.target.value)} />
            </div>
            <div>
              <label className="form-label" htmlFor="owner-password">
                Mot de passe
              </label>
              <input
                id="owner-password"
                type="password"
                minLength={6}
                required={!editing}
                className="fx-input"
                placeholder={editing ? "Laisser vide pour conserver le mot de passe" : "Minimum 6 caractères"}
                value={form.ownerPassword}
                onChange={(event) => updateForm("ownerPassword", event.target.value)}
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="form-label" htmlFor="restaurant-logo">Logo</label>
              {logoPreview && <img src={logoPreview} alt={`Logo ${form.name || "du restaurant"}`} style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8, display: "block", marginBottom: 8 }} />}
              <input
                id="restaurant-logo"
                type="file"
                accept="image/*"
                className="fx-input"
                onChange={(event) => {
                  const file = event.target.files?.[0] || null;
                  setLogoFile(file);
                  setLogoPreview(file ? URL.createObjectURL(file) : (editing?.logo ? assetUrl(editing.logo) : null));
                }}
              />
            </div>
          </div>
          <div className="restaurant-form-actions">
            <button
              type="submit"
              className="fx-btn fx-btn-primary"
              style={{ borderRadius: 50 }}
              disabled={saving}
            >
              {saving ? "Enregistrement..." : editing ? "Enregistrer" : "Créer"}
            </button>
            <button type="button" className="fx-btn fx-btn-ghost" style={{ borderRadius: 50 }} onClick={() => setShowForm(false)} disabled={saving}>
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="fx-card restaurant-list-card">
        <div className="restaurant-list-heading">
          <div>
            <h2>Liste des restaurants</h2>
            <p>{pagination.total} résultat{pagination.total === 1 ? "" : "s"}{statusFilter !== "all" ? ` · ${STATUS_LABELS[statusFilter]?.toLowerCase()}` : ""}</p>
          </div>
          <span className="restaurant-list-count">{restaurants.length} sur cette page</span>
        </div>
        {loadError ? (
          <div style={{ padding: 32, textAlign: "center" }}>
            <div role="alert" style={{ color: "var(--danger)", marginBottom: 12 }}>{loadError}</div>
            <button className="fx-btn fx-btn-primary" onClick={() => setReloadKey((key) => key + 1)}>Réessayer</button>
          </div>
        ) : loading ? (
          <div style={{ padding: 40, textAlign: "center" }}>Chargement des restaurants...</div>
        ) : restaurants.length === 0 ? (
          <div className="restaurant-empty-state">
            <div className="restaurant-empty-icon" aria-hidden="true">🔎</div>
            <h3>Aucun restaurant trouvé</h3>
            <p>Essaie de modifier la recherche ou le filtre de statut.</p>
            {(search || statusFilter !== "all") && (
              <button
                type="button"
                className="fx-btn fx-btn-ghost"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPage(1);
                }}
              >
                Effacer les filtres
              </button>
            )}
          </div>
        ) : (
          <div className="restaurant-card-list">
            {restaurants.map((restaurant) => (
              <article className="restaurant-item-card" key={restaurant._id}>
                <div className="restaurant-item-head">
                  <div className="restaurant-item-identity">
                    {restaurant.logo
                      ? <img className="restaurant-item-logo" src={assetUrl(restaurant.logo)} alt={`Logo ${restaurant.name}`} />
                      : <div className="restaurant-item-logo restaurant-item-logo-placeholder" aria-hidden="true">🏪</div>}
                    <div className="restaurant-item-name">
                      <h3>{restaurant.name}</h3>
                      <p>{restaurant.address?.city || "Ville non renseignée"}</p>
                    </div>
                  </div>
                  <div className="restaurant-item-badges">
                    <span className={`fx-badge fx-badge-${badgeClass(restaurant.status)}`}>
                      {STATUS_LABELS[restaurant.status] || restaurant.status}
                    </span>
                    <span className={`restaurant-open-badge${restaurant.isOpen ? " is-open" : ""}`}>
                      {restaurant.isOpen ? "Service ouvert" : "Service fermé"}
                    </span>
                  </div>
                </div>

                <div className="restaurant-item-info">
                  <div className="restaurant-info-field">
                    <span>Propriétaire</span>
                    <strong>{[restaurant.owner?.firstName, restaurant.owner?.lastName].filter(Boolean).join(" ") || "Non renseigné"}</strong>
                    <small>{restaurant.owner?.email || "—"}</small>
                  </div>
                  <div className="restaurant-info-field">
                    <span>Téléphone</span>
                    <strong>{restaurant.phone || "Non renseigné"}</strong>
                  </div>
                  <div className="restaurant-info-field">
                    <span>Adresse</span>
                    <strong>{[restaurant.address?.street, restaurant.address?.city, restaurant.address?.zip].filter(Boolean).join(", ") || "Non renseignée"}</strong>
                  </div>
                  <div className="restaurant-info-field">
                    <span>Frais de livraison</span>
                    <strong>{restaurant.deliveryFee ?? 0} DT</strong>
                  </div>
                </div>

                <div className="restaurant-item-actions">
                  <div className="restaurant-item-buttons">
                    <button type="button" className="fx-btn fx-btn-ghost fx-btn-sm" disabled={Boolean(busyAction)} onClick={() => showDetails(restaurant)}>Voir la fiche</button>
                    <button type="button" className="fx-btn fx-btn-ghost fx-btn-sm" disabled={Boolean(busyAction)} onClick={() => openEdit(restaurant)}>Modifier</button>
                    {restaurant.status === "pending" && (
                      <>
                        <button type="button" className="fx-btn fx-btn-primary fx-btn-sm" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "approve")} onClick={() => runRestaurantAction(restaurant, "approve")}>{actionIsBusy(restaurant, "approve") ? "Validation..." : "Approuver"}</button>
                        <button type="button" className="fx-btn fx-btn-danger fx-btn-sm" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "reject")} onClick={() => runRestaurantAction(restaurant, "reject")}>{actionIsBusy(restaurant, "reject") ? "Refus..." : "Refuser"}</button>
                      </>
                    )}
                    {restaurant.status === "active" && (
                      <button type="button" className="fx-btn fx-btn-danger fx-btn-sm" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "block")} onClick={() => runRestaurantAction(restaurant, "block")}>{actionIsBusy(restaurant, "block") ? "Blocage..." : "Bloquer"}</button>
                    )}
                    {restaurant.status === "blocked" && (
                      <button type="button" className="fx-btn fx-btn-primary fx-btn-sm" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "unblock")} onClick={() => runRestaurantAction(restaurant, "unblock")}>{actionIsBusy(restaurant, "unblock") ? "Déblocage..." : "Débloquer"}</button>
                    )}
                    {restaurant.status === "inactive" && (
                      <button type="button" className="fx-btn fx-btn-primary fx-btn-sm" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "approve")} onClick={() => runRestaurantAction(restaurant, "approve")}>{actionIsBusy(restaurant, "approve") ? "Activation..." : "Activer"}</button>
                    )}
                  </div>
                  <button type="button" className="restaurant-delete-button" disabled={Boolean(busyAction)} aria-busy={actionIsBusy(restaurant, "delete")} onClick={() => remove(restaurant)}>
                    {actionIsBusy(restaurant, "delete") ? "Suppression..." : "Supprimer ce restaurant"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {!loading && !loadError && pagination.total > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 16 }}>
          <span style={{ color: "var(--text-muted)" }}>
            {pagination.total} restaurant{pagination.total > 1 ? "s" : ""} · page {page} sur {totalPages}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="fx-btn fx-btn-ghost" disabled={page <= 1} onClick={() => setPage((currentPage) => currentPage - 1)}>Précédent</button>
            <button className="fx-btn fx-btn-ghost" disabled={page >= totalPages} onClick={() => setPage((currentPage) => currentPage + 1)}>Suivant</button>
          </div>
        </div>
      )}

      {selectedRestaurant && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !detailLoading) setSelectedRestaurant(null);
          }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15, 23, 42, 0.55)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="restaurant-details-title" className="fx-card" style={{ width: "min(680px, 100%)", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 16, marginBottom: 20 }}>
              <div>
                <h2 id="restaurant-details-title" style={{ margin: 0 }}>{selectedRestaurant.name}</h2>
                <span className={`fx-badge fx-badge-${badgeClass(selectedRestaurant.status)}`}>
                  {STATUS_LABELS[selectedRestaurant.status] || selectedRestaurant.status}
                </span>
              </div>
              <button className="fx-btn fx-btn-ghost fx-btn-sm" onClick={() => setSelectedRestaurant(null)}>Fermer</button>
            </div>
            {detailLoading ? <div role="status">Chargement des détails...</div> : detailError ? (
              <div role="alert" style={{ color: "var(--danger)" }}>{detailError}</div>
            ) : (
              <>
                {selectedRestaurant.logo && <img src={assetUrl(selectedRestaurant.logo)} alt={`Logo ${selectedRestaurant.name}`} style={{ width: 88, height: 88, objectFit: "cover", borderRadius: 12, marginBottom: 16 }} />}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                  <div><strong>Propriétaire</strong><div>{selectedRestaurant.owner?.firstName} {selectedRestaurant.owner?.lastName}</div></div>
                  <div><strong>Email</strong><div>{selectedRestaurant.owner?.email || "—"}</div></div>
                  <div><strong>Téléphone restaurant</strong><div>{selectedRestaurant.phone || "—"}</div></div>
                  <div><strong>Frais de livraison</strong><div>{selectedRestaurant.deliveryFee ?? 0} DT</div></div>
                  <div><strong>Adresse</strong><div>{[selectedRestaurant.address?.street, selectedRestaurant.address?.city, selectedRestaurant.address?.zip].filter(Boolean).join(", ") || "—"}</div></div>
                  <div><strong>Ouvert actuellement</strong><div>{selectedRestaurant.isOpen ? "Oui" : "Non"}</div></div>
                  <div><strong>Créé le</strong><div>{selectedRestaurant.createdAt ? new Date(selectedRestaurant.createdAt).toLocaleDateString("fr-TN") : "—"}</div></div>
                  <div><strong>Note</strong><div>{selectedRestaurant.rating ?? 0} / 5</div></div>
                  <div style={{ gridColumn: "1 / -1" }}><strong>Description</strong><div>{selectedRestaurant.description || "Aucune description."}</div></div>
                </div>
                {selectedRestaurant.openingHours?.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <strong>Horaires</strong>
                    <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                      {selectedRestaurant.openingHours.map((hours, index) => (
                        <li key={`${hours.day || "day"}-${index}`}>
                          {hours.day}: {hours.isClosed ? "Fermé" : `${hours.open || hours.openTime || "—"} - ${hours.close || hours.closeTime || "—"}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
