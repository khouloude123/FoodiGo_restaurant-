import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import "../styles/design-system.css";

export default function RestaurantLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="restaurant-layout">
      {sidebarOpen && (
        <button
          aria-label="Fermer le menu"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar
        isOpen={sidebarOpen}
        onNavigate={() => setSidebarOpen(false)}
      />
      <div className="restaurant-main">
        <Header onMenuClick={() => setSidebarOpen((open) => !open)} />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}