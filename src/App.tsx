import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import RepairList from "@/pages/RepairList";
import RepairNew from "@/pages/RepairNew";
import RepairDetail from "@/pages/RepairDetail";
import Inventory from "@/pages/Inventory";
import StockLogs from "@/pages/StockLogs";
import Reports from "@/pages/Reports";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="repairs" element={<RepairList />} />
          <Route path="repairs/new" element={<RepairNew />} />
          <Route path="repairs/:id" element={<RepairDetail />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="stock-logs" element={<StockLogs />} />
          <Route path="reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
