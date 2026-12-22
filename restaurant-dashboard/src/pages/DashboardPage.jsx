import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import "./DashboardPage.css";

const STATUS_LABEL = {
  pending: "En attente",
  accepted: "Acceptée",
  preparing: "En préparation",
  ready: "Prête",
  assigned_to_delivery: "Assignée",
  picked_up: "Récupérée",
  on_the_way: "En route",
  delivered: "Livrée",
  rejected: "Refusée",
  cancelled: "Annulée",
};

const formatAmount = (value) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(
    Number(value ?? 0),
  );

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getStats = useCallback(async () => {
    try {
      const response = await api.get("/owner/stats");
      return { data: response.data.data, error: "" };
    } catch (requestError) {
      return {
        data: null,
        error:
          requestError.response?.data?.error?.message ||
          requestError.message ||
          "Impossible de charger le tableau de bord.",
      };
    }
  }, []);

  useEffect(() => {
    let active = true;
    getStats().then((result) => {
      if (!active) return;
      setData(result.data);
      setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [getStats]);

  const handleRetry = async () => {
    setLoading(true);
    setError("");
    const result = await getStats();
    setData(result.data);
    setError(result.error);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="dashboard-state fx-card" role="status">
        <span className="dashboard-spinner" aria-hidden="true" />
        <span>Chargement de votre activité…</span>
      </div>
    );
  }

  if (error) {
    return (
      <section className="dashboard-state fx-card" role="alert">
        <span className="dashboard-state-icon" aria-hidden="true">!</span>
        <h1>Le tableau de bord est indisponible</h1>
        <p>{error}</p>
        <button
          className="fx-btn fx-btn-primary"
          onClick={handleRetry}
          type="button"
        >
          Réessayer
        </button>
      </section>
    );
  }

  if (!data?.currentRestaurant) {
    return (
      <section className="dashboard-state fx-card">
        <span className="dashboard-state-icon" aria-hidden="true">🍽️</span>
        <h1>Aucun restaurant associé</h1>
        <p>Votre espace affichera les statistiques dès qu’un restaurant sera configuré.</p>
      </section>
    );
  }

  const { counts, revenue } = data;
  const recentOrders = data.recentOrders ?? [];
  const topProducts = data.topProducts ?? [];
  const highestProductCount = Math.max(...topProducts.map((product) => product.total), 1);
  const statCards = [
    {
      label: "Commandes aujourd’hui",
      value: counts.ordersToday,
      icon: "📦",
      tone: "blue",
    },
    {
      label: "En attente",
      value: counts.pending,
      icon: "⌛",
      tone: "amber",
    },
    {
      label: "Commandes en cours",
      value: counts.activeOrders,
      icon: "🔥",
      tone: "violet",
    },
    {
      label: "Revenus aujourd’hui",
      value: `${formatAmount(revenue.today)} DT`,
      icon: "↗",
      tone: "green",
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <div className="dashboard-eyebrow">
            <span className="dashboard-live-dot" />
            VOTRE ACTIVITÉ
          </div>
          <h1 className="dashboard-title">Tableau de bord</h1>
          <p className="dashboard-subtitle">
            Bonjour, voici l’activité de{" "}
            <strong>{data.currentRestaurant.name}</strong>.
          </p>
        </div>
        <div className="dashboard-date">
          <span aria-hidden="true">◷</span>
          {new Date().toLocaleDateString("fr-FR", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </div>
      </div>

      <section aria-label="Statistiques du jour" className="dashboard-stats">
        {statCards.map((card) => (
          <article className={`fx-stat dashboard-stat dashboard-stat--${card.tone}`} key={card.label}>
            <div aria-hidden="true" className="fx-stat-icon">{card.icon}</div>
            <div className="fx-stat-body">
              <div className="fx-stat-value">{card.value}</div>
              <div className="fx-stat-label">{card.label}</div>
            </div>
          </article>
        ))}
      </section>

      <div className="dashboard-main-grid">
        <section className="fx-card dashboard-orders">
          <div className="dashboard-section-heading">
            <div>
              <h2>Commandes en cours</h2>
              <p>Suivez les commandes à préparer et à remettre.</p>
            </div>
            <Link className="dashboard-text-link" to="/orders">
              Toutes les commandes <span aria-hidden="true">→</span>
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="dashboard-empty">
              <span aria-hidden="true">✨</span>
              <strong>Tout est à jour</strong>
              <p>Aucune commande en cours pour le moment.</p>
            </div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="fx-table dashboard-orders-table">
                <thead>
                  <tr>
                    <th>Commande</th>
                    <th>Client</th>
                    <th>Montant</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td><code>#{order.orderNumber}</code></td>
                      <td className="dashboard-customer">
                        {order.client?.firstName} {order.client?.lastName}
                      </td>
                      <td className="dashboard-order-total">
                        {formatAmount(order.total)} DT
                      </td>
                      <td>
                        <span className={`fx-badge fx-badge-${order.status}`}>
                          {STATUS_LABEL[order.status] || order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="dashboard-side">
          <section aria-label="Revenus cumulés" className="dashboard-revenue">
            <div className="dashboard-revenue-top">
              <span className="dashboard-revenue-icon" aria-hidden="true">↗</span>
              <span className="dashboard-revenue-caption">REVENUS CUMULÉS</span>
            </div>
            <div className="dashboard-revenue-value">
              {formatAmount(revenue.total)} <span>DT</span>
            </div>
            <div className="dashboard-revenue-foot">
              <span className="dashboard-revenue-dot" />
              {counts.availableProducts} produits disponibles
            </div>
          </section>

          <section className="fx-card dashboard-products">
            <div className="dashboard-section-heading dashboard-products-heading">
              <div>
                <h2>Meilleures ventes</h2>
                <p>Vos produits les plus commandés.</p>
              </div>
              <span aria-hidden="true" className="dashboard-trophy">🏆</span>
            </div>

            {topProducts.length === 0 ? (
              <div className="dashboard-products-empty">
                Les meilleures ventes apparaîtront après vos premières commandes.
              </div>
            ) : (
              <ol className="dashboard-product-list">
                {topProducts.map((product, index) => (
                  <li className="dashboard-product" key={product._id}>
                    <span className={`dashboard-product-rank${index === 0 ? " is-first" : ""}`}>
                      {index + 1}
                    </span>
                    <div className="dashboard-product-info">
                      <div className="dashboard-product-line">
                        <span className="dashboard-product-name">{product.name}</span>
                        <span className="dashboard-product-count">{product.total}</span>
                      </div>
                      <div className="dashboard-product-track">
                        <span
                          className="dashboard-product-progress"
                          style={{
                            width: `${Math.max(8, (product.total / highestProductCount) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
