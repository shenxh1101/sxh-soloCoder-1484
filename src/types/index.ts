export interface Vehicle {
  id: string;
  plateNumber: string;
  ownerPhone: string;
  ownerName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RepairItem {
  id: string;
  repairOrderId: string;
  partId: string;
  partName: string;
  partSpec: string;
  partUnit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export type PaymentMethod = '现金' | '微信' | '支付宝' | '银行卡' | '挂账';

export interface PaymentRecord {
  id: string;
  repairOrderId: string;
  plateNumber: string;
  ownerName?: string;
  amount: number;
  method: PaymentMethod;
  note?: string;
  createdAt: string;
}

export interface RepairOrder {
  id: string;
  vehicleId: string;
  plateNumber: string;
  ownerPhone: string;
  ownerName?: string;
  faultDescription: string;
  faultType: string;
  laborFee: number;
  totalAmount: number;
  status: '已完成' | '待付款' | '已作废';
  paidAt?: string;
  voidedAt?: string;
  voidReason?: string;
  notes?: string;
  repairDate: string;
  createdAt: string;
  printCount: number;
  items: RepairItem[];
}

export interface Part {
  id: string;
  name: string;
  spec: string;
  category: string;
  stock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrder {
  id: string;
  supplier: string;
  purchaseOrderNo: string;
  purchaseDate: string;
  totalAmount: number;
  items: PurchaseOrderItem[];
  createdAt: string;
}

export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  partId: string;
  partName: string;
  partSpec: string;
  quantity: number;
  purchasePrice: number;
  subtotal: number;
}

export interface StockLog {
  id: string;
  partId: string;
  partName?: string;
  partSpec?: string;
  type: '入库' | '出库';
  quantity: number;
  reason: string;
  relatedOrderId?: string;
  relatedPlateNumber?: string;
  purchaseOrderId?: string;
  supplier?: string;
  purchaseOrderNo?: string;
  purchasePrice?: number;
  createdAt: string;
}

export interface PartUsageDetail {
  repairOrderId: string;
  plateNumber: string;
  repairDate: string;
  quantity: number;
  amount: number;
}

export interface PartPurchaseRecord {
  id: string;
  partId: string;
  quantity: number;
  purchasePrice: number;
  supplier?: string;
  purchaseOrderNo?: string;
  createdAt: string;
}

export interface SupplierStats {
  supplier: string;
  totalPurchaseAmount: number;
  purchaseCount: number;
  parts: { partId: string; name: string; spec: string; quantity: number; amount: number }[];
}

export interface MonthlyStats {
  totalRevenue: number;
  totalPartCost: number;
  grossProfit: number;
  paidRevenue: number;
  unpaidRevenue: number;
  paymentMethodStats: { method: PaymentMethod; amount: number }[];
  faultTypeStats: { type: string; count: number }[];
  partUsageStats: {
    partId: string;
    name: string;
    spec: string;
    quantity: number;
    amount: number;
  }[];
  dailyRevenue: { date: string; revenue: number }[];
}
