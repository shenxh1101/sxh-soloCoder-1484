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
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface RepairOrder {
  id: string;
  vehicleId: string;
  plateNumber: string;
  ownerPhone: string;
  faultDescription: string;
  faultType: string;
  laborFee: number;
  totalAmount: number;
  status: '已完成' | '待付款';
  notes?: string;
  repairDate: string;
  createdAt: string;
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

export interface StockLog {
  id: string;
  partId: string;
  type: '入库' | '出库';
  quantity: number;
  reason: string;
  relatedOrderId?: string;
  createdAt: string;
}

export interface MonthlyStats {
  totalRevenue: number;
  totalPartCost: number;
  grossProfit: number;
  faultTypeStats: { type: string; count: number }[];
  partUsageStats: { name: string; quantity: number; amount: number }[];
  dailyRevenue: { date: string; revenue: number }[];
}
