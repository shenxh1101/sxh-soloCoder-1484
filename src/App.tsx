import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import RepairList from "@/pages/RepairList";
import RepairNew from "@/pages/RepairNew";
import RepairDetail from "@/pages/RepairDetail";
import Inventory from "@/pages/Inventory";
import StockLogs from "@/pages/StockLogs";
import Reports from "@/pages/Reports";
import PrintReceipt from "@/pages/PrintReceipt";
import DebtLedger from "@/pages/DebtLedger";
import PaymentRecords from "@/pages/PaymentRecords";
import PurchaseOrders from "@/pages/PurchaseOrders";
import Reconciliation from "@/pages/Reconciliation";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/print/:id" element={<PrintReceipt />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="repairs" element={<RepairList />} />
          <Route path="repairs/new" element={<RepairNew />} />
          <Route path="repairs/:id" element={<RepairDetail />} />
          <Route path="debt-ledger" element={<DebtLedger />} />
          <Route path="payment-records" element={<PaymentRecords />} />
          <Route path="purchase-orders" element={<PurchaseOrders />}>
            <Route path=":id" element={<PurchaseOrders />} />
          </Route>
          <Route path="reconciliation" element={<Reconciliation />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="stock-logs" element={<StockLogs />} />
          <Route path="reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
