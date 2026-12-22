import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ClientsPage from "./pages/ClientsPage";
import RestaurantsPage from "./pages/RestaurantsPage";
import DriversPage from "./pages/DriversPage";
import OrdersPage from "./pages/OrdersPage";
import WalletAdminPage from "./pages/WalletAdminPage";
import ClaimsAdminPage from "./pages/ClaimsAdminPage";
import PaymentsAdminPage from "./pages/PaymentsAdminPage";
import CommissionsAdminPage from "./pages/CommissionsAdminPage";
import TransactionsAdminPage from "./pages/TransactionsAdminPage";
import NotificationsAdminPage from "./pages/NotificationsAdminPage";
import SettingsAdminPage from "./pages/SettingsAdminPage";
import AdminLayout from "./layouts/AdminLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="restaurants" element={<RestaurantsPage />} />
        <Route path="drivers" element={<DriversPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="wallets" element={<WalletAdminPage />} />
        <Route path="claims" element={<ClaimsAdminPage />} />
        <Route path="payments" element={<PaymentsAdminPage />} />
        <Route path="commissions" element={<CommissionsAdminPage />} />
        <Route path="transactions" element={<TransactionsAdminPage />} />
        <Route path="notifications" element={<NotificationsAdminPage />} />
        <Route path="settings" element={<SettingsAdminPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
