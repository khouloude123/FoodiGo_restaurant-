import { useEffect, useState } from "react";
import api from "../api/axios";

export default function TransactionsAdminPage() {
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/admin/transactions", { params: { page } })
      .then((response) => {
        if (!active) return;
        setTransactions(response.data.data.transactions);
        setPagination(response.data.data.pagination);
      })
      .catch((err) => active && setError(err.response?.data?.error?.message || "Impossible de charger les transactions"))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [page]);

  return (
    <div>
      <div className="fx-page-head"><div><div className="fx-page-title">Transactions</div><div className="fx-page-subtitle">Historique des mouvements des wallets restaurants</div></div></div>
      {error && <div className="fx-card" style={{ color: "var(--danger)", marginBottom: 16 }}>{error}</div>}
      <div className="fx-card" style={{ padding: 0, overflowX: "auto" }}>
        {loading ? <div style={{ padding: 40 }}>Chargement...</div> : transactions.length === 0 ? <div style={{ padding: 40, textAlign: "center" }}>Aucune transaction enregistrée</div> : (
          <table className="fx-table"><thead><tr><th>Date</th><th>Restaurant</th><th>Description</th><th>Type</th><th>Statut</th><th>Montant</th></tr></thead>
            <tbody>{transactions.map((transaction) => <tr key={transaction._id}>
              <td>{new Date(transaction.createdAt).toLocaleString("fr-FR")}</td><td>{transaction.restaurantName}</td><td>{transaction.description}</td>
              <td>{transaction.type}</td><td>{transaction.status}</td><td>{transaction.type === "debit" ? "−" : "+"}{transaction.amount.toFixed(3)} DT</td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
      {pagination?.pages > 1 && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 16 }}>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Précédent</button>
        <span>Page {pagination.page} / {pagination.pages}</span>
        <button className="fx-btn fx-btn-ghost fx-btn-sm" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Suivant</button>
      </div>}
    </div>
  );
}
