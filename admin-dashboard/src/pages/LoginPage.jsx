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
    <main className="login-wrapper login-admin">
      <section className="login-shell">
        <aside className="login-brand-panel">
          <div className="login-brand-mark" aria-hidden="true">🍔</div>
          <p className="login-eyebrow">ESPACE ADMINISTRATION</p>
          <h2 className="login-brand-title">La plateforme,<br />sous contrôle.</h2>
          <p className="login-brand-copy">Gérez les restaurants, les commandes et les opérations FoodiGo depuis un espace unique.</p>
          <div className="login-brand-footer">FOODIGO <span>·</span> ADMIN</div>
        </aside>

        <div className="login-form-panel">
          <div className="login-mobile-mark" aria-hidden="true">🍔</div>
          <p className="login-eyebrow">BON RETOUR</p>
          <h1 className="login-title">Connexion Admin</h1>
          <p className="login-subtitle">Connectez-vous pour gérer la plateforme.</p>

          {(localError || error) && (
            <div className="login-error" role="alert">{localError || error}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label className="login-label" htmlFor="admin-email">Adresse e-mail</label>
              <input
                id="admin-email"
                type="email"
                className="fx-input login-input"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="login-field login-field-last">
              <label className="login-label" htmlFor="admin-password">Mot de passe</label>
              <input
                id="admin-password"
                type="password"
                className="fx-input login-input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="fx-btn fx-btn-primary login-submit" disabled={loading}>
              {loading ? "Connexion..." : "Se connecter"}
              {!loading && <span aria-hidden="true">→</span>}
            </button>
          </form>

        </div>
      </section>
    </main>
  );
}
