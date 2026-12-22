import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./LoginPage.css";

export default function LoginPage() {
  const { login, isAuthenticated, loading, error } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setLocalError(err.message);
    }
  };

  return (
    <main className="login-wrapper login-restaurant">
      <section className="login-shell">
        <aside className="login-brand-panel">
          <div className="login-brand-mark" aria-hidden="true">🍽️</div>
          <p className="login-eyebrow">ESPACE RESTAURANT</p>
          <h2 className="login-brand-title">Votre restaurant,<br />en toute simplicité.</h2>
          <p className="login-brand-copy">Retrouvez vos commandes et gérez votre activité FoodiGo depuis un espace dédié.</p>
          <div className="login-brand-footer">FOODIGO <span>·</span> RESTAURANT</div>
        </aside>

        <div className="login-form-panel">
          <div className="login-mobile-mark" aria-hidden="true">🍽️</div>
          <p className="login-eyebrow">BON RETOUR</p>
          <h1 className="login-title">Connexion Restaurant</h1>
          <p className="login-subtitle">Connectez-vous pour gérer votre restaurant.</p>

          {(localError || error) && (
            <div className="login-error" role="alert">{localError || error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label" htmlFor="restaurant-email">Adresse e-mail</label>
              <input
                id="restaurant-email"
                type="email"
                className="input login-input"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="login-field login-field-last">
              <label className="login-label" htmlFor="restaurant-password">Mot de passe</label>
              <input
                id="restaurant-password"
                type="password"
                className="input login-input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn-primary login-submit" disabled={loading}>
              {loading && <span className="spinner" />}
              {loading ? "Connexion..." : "Se connecter"}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>

        </div>
      </section>
    </main>
  );
}
