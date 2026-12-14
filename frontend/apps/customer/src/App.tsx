import { Navigate, Route, Routes } from "react-router-dom";
import { ScanPage } from "./pages/ScanPage";
import { MenuPage } from "./pages/MenuPage";
import { OrdersPage } from "./pages/OrdersPage";

export function App() {
  return (
    <Routes>
      <Route path="/t/:token" element={<ScanPage />} />
      <Route path="/menu" element={<MenuPage />} />
      <Route path="/orders" element={<OrdersPage />} />
      <Route path="/" element={<Navigate to="/menu" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}