import { useEffect, useState } from "react";
import api from "../api/axios";

export default function ReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/owner/reviews")
      .then((res) => {
        if (active) setReviews(res.data.data.reviews || []);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error?.message || "Impossible de charger les avis");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div style={{ padding: 40 }}>Chargement...</div>;

  return (
    <div>
      <div className="fx-page-head">
        <div>
          <div className="fx-page-title">Avis clients</div>
          <div className="fx-page-subtitle">Consultez les évaluations de vos restaurants</div>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 16, padding: 12, background: "var(--danger-bg)", color: "var(--danger)", borderRadius: 8 }}>
          {error}
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="fx-card" style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>⭐</div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>Aucun avis pour le moment</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 24 }}>
          {reviews.map((review) => (
            <div key={review._id} className="fx-card">
              <div style={{ color: "var(--warning)", fontWeight: 800, marginBottom: 8 }}>
                {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
              </div>
              <div style={{ marginBottom: 12 }}>{review.comment || "Sans commentaire"}</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {review.client?.firstName} {review.client?.lastName}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
