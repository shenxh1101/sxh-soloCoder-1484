import { create } from 'zustand';
import { Part, RepairOrder, Vehicle, StockLog, MonthlyStats, PartUsageDetail, PartPurchaseRecord, RepairItem, PaymentRecord, PaymentMethod, PurchaseOrder, SupplierStats } from '@/types';
import { mockData } from '@/data/mockData';

interface AppState {
  parts: Part[];
  repairOrders: RepairOrder[];
  vehicles: Vehicle[];
  stockLogs: StockLog[];
  paymentRecords: PaymentRecord[];
  purchaseOrders: PurchaseOrder[];
  addRepairOrder: (order: RepairOrder) => void;
  updateRepairOrder: (orderId: string, updates: {
    items?: RepairItem[];
    laborFee?: number;
    faultDescription?: string;
    faultType?: string;
  }) => boolean;
  voidRepairOrder: (orderId: string, reason: string) => void;
  updateRepairOrderStatus: (orderId: string, status: '已完成' | '待付款', paymentInfo?: {
    method: PaymentMethod;
    note?: string;
  }) => void;
  addPart: (part: Part) => void;
  updatePart: (part: Part) => void;
  stockIn: (partId: string, quantity: number, reason: string, extra?: {
    supplier?: string;
    purchaseOrderNo?: string;
    purchasePrice?: number;
    purchaseOrderId?: string;
  }) => void;
  incrementPrintCount: (orderId: string) => void;
  getVehicleByPlate: (plate: string) => Vehicle | undefined;
  getRepairOrdersByPlate: (plate: string) => RepairOrder[];
  getLowStockParts: () => Part[];
  getMonthlyStats: (year: number, month: number) => MonthlyStats;
  getPartUsageDetails: (partId: string, year: number, month: number) => PartUsageDetail[];
  getPartPurchaseRecords: (partId: string) => PartPurchaseRecord[];
  getUnpaidOrders: (filters?: { plateNumber?: string; ownerName?: string; month?: string }) => RepairOrder[];
  getPaymentRecords: (filters?: { year?: number; month?: number; method?: PaymentMethod }) => PaymentRecord[];
  getSupplierStats: () => SupplierStats[];
  getSupplierList: () => string[];
}

const STORAGE_KEY = 'repair-shop-data';

const loadFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    console.error('Failed to load data from localStorage');
  }
  return null;
};

const saveToStorage = (state: Partial<AppState>) => {
  try {
    const data = {
      parts: state.parts,
      repairOrders: state.repairOrders,
      vehicles: state.vehicles,
      stockLogs: state.stockLogs,
      paymentRecords: state.paymentRecords,
      purchaseOrders: state.purchaseOrders,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    console.error('Failed to save data to localStorage');
  }
};

const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const useStore = create<AppState>((set, get) => {
  const initialData = loadFromStorage() || { ...mockData, paymentRecords: [], purchaseOrders: [] };

  return {
    parts: initialData.parts,
    repairOrders: initialData.repairOrders.map((o: RepairOrder) => ({ ...o, printCount: o.printCount || 0 })),
    vehicles: initialData.vehicles,
    stockLogs: initialData.stockLogs,
    paymentRecords: initialData.paymentRecords || [],
    purchaseOrders: initialData.purchaseOrders || [],

    addRepairOrder: (order: RepairOrder) => {
      const { parts, stockLogs } = get();

      const partQtyMap = new Map<string, number>();
      order.items.forEach((item) => {
        const current = partQtyMap.get(item.partId) || 0;
        partQtyMap.set(item.partId, current + item.quantity);
      });

      const newStockLogs: StockLog[] = [];
      partQtyMap.forEach((totalQty, partId) => {
        const part = parts.find((p) => p.id === partId);
        newStockLogs.push({
          id: generateId(),
          partId,
          partName: part?.name,
          partSpec: part?.spec,
          type: '出库',
          quantity: totalQty,
          reason: '维修使用',
          relatedOrderId: order.id,
          relatedPlateNumber: order.plateNumber,
          createdAt: new Date().toISOString(),
        });
      });

      const updatedParts = parts.map((part) => {
        const totalUsed = partQtyMap.get(part.id) || 0;
        if (totalUsed > 0) {
          return {
            ...part,
            stock: Math.max(0, part.stock - totalUsed),
            updatedAt: new Date().toISOString(),
          };
        }
        return part;
      });

      let existingVehicle = get().vehicles.find(
        (v) => v.plateNumber === order.plateNumber
      );

      if (!existingVehicle) {
        const newVehicle: Vehicle = {
          id: generateId(),
          plateNumber: order.plateNumber,
          ownerPhone: order.ownerPhone,
          ownerName: order.ownerName,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set({ vehicles: [...get().vehicles, newVehicle] });
      } else {
        const updatedVehicle = {
          ...existingVehicle,
          ownerPhone: order.ownerPhone,
          ownerName: order.ownerName || existingVehicle.ownerName,
          updatedAt: new Date().toISOString(),
        };
        set({
          vehicles: get().vehicles.map((v) =>
            v.id === existingVehicle!.id ? updatedVehicle : v
          ),
        });
      }

      const newState = {
        repairOrders: [...get().repairOrders, { ...order, printCount: 0 }],
        parts: updatedParts,
        stockLogs: [...stockLogs, ...newStockLogs],
      };
      set(newState);
      saveToStorage(get());
    },

    updateRepairOrder: (orderId, updates) => {
      const { repairOrders, parts, stockLogs } = get();
      const order = repairOrders.find((o) => o.id === orderId);
      if (!order || order.status === '已作废') return false;

      const oldPartQtyMap = new Map<string, number>();
      order.items.forEach((item) => {
        const current = oldPartQtyMap.get(item.partId) || 0;
        oldPartQtyMap.set(item.partId, current + item.quantity);
      });

      let newItems = order.items;
      let newLaborFee = order.laborFee;
      let newFaultDescription = order.faultDescription;
      let newFaultType = order.faultType;

      if (updates.items !== undefined) newItems = updates.items;
      if (updates.laborFee !== undefined) newLaborFee = updates.laborFee;
      if (updates.faultDescription !== undefined) newFaultDescription = updates.faultDescription;
      if (updates.faultType !== undefined) newFaultType = updates.faultType;

      const newPartQtyMap = new Map<string, number>();
      newItems.forEach((item) => {
        const current = newPartQtyMap.get(item.partId) || 0;
        newPartQtyMap.set(item.partId, current + item.quantity);
      });

      const allPartIds = new Set([...oldPartQtyMap.keys(), ...newPartQtyMap.keys()]);
      const deltaMap = new Map<string, number>();
      allPartIds.forEach((partId) => {
        const oldQty = oldPartQtyMap.get(partId) || 0;
        const newQty = newPartQtyMap.get(partId) || 0;
        const delta = newQty - oldQty;
        if (delta !== 0) deltaMap.set(partId, delta);
      });

      for (const [partId, delta] of deltaMap) {
        const part = parts.find((p) => p.id === partId);
        if (!part) continue;
        if (delta > 0 && part.stock < delta) {
          return false;
        }
      }

      const updatedParts = parts.map((part) => {
        const delta = deltaMap.get(part.id);
        if (delta !== undefined) {
          return {
            ...part,
            stock: Math.max(0, part.stock - delta),
            updatedAt: new Date().toISOString(),
          };
        }
        return part;
      });

      const adjustmentLogs: StockLog[] = [];
      deltaMap.forEach((delta, partId) => {
        const part = parts.find((p) => p.id === partId);
        if (delta > 0) {
          adjustmentLogs.push({
            id: generateId(),
            partId,
            partName: part?.name,
            partSpec: part?.spec,
            type: '出库',
            quantity: delta,
            reason: '维修单修改-补扣',
            relatedOrderId: orderId,
            relatedPlateNumber: order.plateNumber,
            createdAt: new Date().toISOString(),
          });
        } else if (delta < 0) {
          adjustmentLogs.push({
            id: generateId(),
            partId,
            partName: part?.name,
            partSpec: part?.spec,
            type: '入库',
            quantity: Math.abs(delta),
            reason: '维修单修改-冲正',
            relatedOrderId: orderId,
            relatedPlateNumber: order.plateNumber,
            createdAt: new Date().toISOString(),
          });
        }
      });

      const partsTotal = newItems.reduce((sum, item) => sum + item.subtotal, 0);
      const newTotalAmount = partsTotal + newLaborFee;

      const updatedOrder: RepairOrder = {
        ...order,
        items: newItems,
        laborFee: newLaborFee,
        faultDescription: newFaultDescription,
        faultType: newFaultType,
        totalAmount: newTotalAmount,
      };

      const newState = {
        repairOrders: repairOrders.map((o) => (o.id === orderId ? updatedOrder : o)),
        parts: updatedParts,
        stockLogs: [...stockLogs, ...adjustmentLogs],
      };
      set(newState);
      saveToStorage(get());
      return true;
    },

    voidRepairOrder: (orderId: string, reason: string) => {
      const { repairOrders, parts, stockLogs } = get();
      const order = repairOrders.find((o) => o.id === orderId);
      if (!order || order.status === '已作废') return;

      const partQtyMap = new Map<string, number>();
      order.items.forEach((item) => {
        const current = partQtyMap.get(item.partId) || 0;
        partQtyMap.set(item.partId, current + item.quantity);
      });

      const updatedParts = parts.map((part) => {
        const qty = partQtyMap.get(part.id) || 0;
        if (qty > 0) {
          return {
            ...part,
            stock: part.stock + qty,
            updatedAt: new Date().toISOString(),
          };
        }
        return part;
      });

      const reversalLogs: StockLog[] = [];
      partQtyMap.forEach((qty, partId) => {
        const part = parts.find((p) => p.id === partId);
        reversalLogs.push({
          id: generateId(),
          partId,
          partName: part?.name,
          partSpec: part?.spec,
          type: '入库',
          quantity: qty,
          reason: `维修单作废冲正: ${reason}`,
          relatedOrderId: orderId,
          relatedPlateNumber: order.plateNumber,
          createdAt: new Date().toISOString(),
        });
      });

      const voidedOrder: RepairOrder = {
        ...order,
        status: '已作废',
        voidedAt: new Date().toISOString(),
        voidReason: reason,
      };

      const newState = {
        repairOrders: repairOrders.map((o) => (o.id === orderId ? voidedOrder : o)),
        parts: updatedParts,
        stockLogs: [...stockLogs, ...reversalLogs],
      };
      set(newState);
      saveToStorage(get());
    },

    updateRepairOrderStatus: (orderId: string, status: '已完成' | '待付款', paymentInfo?) => {
      const { repairOrders, paymentRecords } = get();
      const now = new Date().toISOString();
      const updatedOrders = repairOrders.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status,
            paidAt: status === '已完成' ? now : undefined,
          };
        }
        return order;
      });

      let newPaymentRecords = paymentRecords;
      if (status === '已完成' && paymentInfo) {
        const order = repairOrders.find((o) => o.id === orderId);
        if (order) {
          const newRecord: PaymentRecord = {
            id: generateId(),
            repairOrderId: orderId,
            plateNumber: order.plateNumber,
            ownerName: order.ownerName,
            amount: order.totalAmount,
            method: paymentInfo.method,
            note: paymentInfo.note,
            createdAt: now,
          };
          newPaymentRecords = [...paymentRecords, newRecord];
        }
      }

      set({ repairOrders: updatedOrders, paymentRecords: newPaymentRecords });
      saveToStorage(get());
    },

    incrementPrintCount: (orderId: string) => {
      const { repairOrders } = get();
      const updatedOrders = repairOrders.map((order) => {
        if (order.id === orderId) {
          return { ...order, printCount: (order.printCount || 0) + 1 };
        }
        return order;
      });
      set({ repairOrders: updatedOrders });
      saveToStorage(get());
    },

    addPart: (part: Part) => {
      set({ parts: [...get().parts, part] });
      saveToStorage(get());
    },

    updatePart: (part: Part) => {
      const updatedPart = { ...part, updatedAt: new Date().toISOString() };
      set({
        parts: get().parts.map((p) => (p.id === part.id ? updatedPart : p)),
      });
      saveToStorage(get());
    },

    stockIn: (partId: string, quantity: number, reason: string, extra?) => {
      const { parts, stockLogs } = get();
      const part = parts.find((p) => p.id === partId);
      if (!part) return;

      let updatedPart = {
        ...part,
        stock: part.stock + quantity,
        updatedAt: new Date().toISOString(),
      };
      if (extra?.purchasePrice !== undefined) {
        updatedPart = { ...updatedPart, costPrice: extra.purchasePrice };
      }

      const newLog: StockLog = {
        id: generateId(),
        partId,
        partName: part.name,
        partSpec: part.spec,
        type: '入库',
        quantity,
        reason,
        supplier: extra?.supplier,
        purchaseOrderNo: extra?.purchaseOrderNo,
        purchasePrice: extra?.purchasePrice,
        purchaseOrderId: extra?.purchaseOrderId,
        createdAt: new Date().toISOString(),
      };

      const newState = {
        parts: parts.map((p) => (p.id === partId ? updatedPart : p)),
        stockLogs: [...stockLogs, newLog],
      };
      set(newState);
      saveToStorage(get());
    },

    getVehicleByPlate: (plate: string) => {
      return get().vehicles.find((v) => v.plateNumber === plate);
    },

    getRepairOrdersByPlate: (plate: string) => {
      return get()
        .repairOrders.filter((o) => o.plateNumber === plate)
        .sort(
          (a, b) =>
            new Date(b.repairDate).getTime() - new Date(a.repairDate).getTime()
        );
    },

    getLowStockParts: () => {
      return get().parts.filter((p) => p.stock < p.minStock);
    },

    getPartUsageDetails: (partId: string, year: number, month: number): PartUsageDetail[] => {
      const { repairOrders } = get();
      const orderMap = new Map<string, { quantity: number; amount: number }>();

      repairOrders.forEach((order) => {
        const date = new Date(order.repairDate);
        if (date.getFullYear() !== year || date.getMonth() !== month - 1) return;
        if (order.status === '已作废') return;

        order.items.forEach((item) => {
          if (item.partId === partId) {
            const existing = orderMap.get(order.id) || { quantity: 0, amount: 0 };
            orderMap.set(order.id, {
              quantity: existing.quantity + item.quantity,
              amount: existing.amount + item.subtotal,
            });
          }
        });
      });

      const details: PartUsageDetail[] = [];
      orderMap.forEach((data, orderId) => {
        const order = repairOrders.find((o) => o.id === orderId);
        if (order) {
          details.push({
            repairOrderId: orderId,
            plateNumber: order.plateNumber,
            repairDate: order.repairDate,
            quantity: data.quantity,
            amount: data.amount,
          });
        }
      });

      return details.sort(
        (a, b) => new Date(b.repairDate).getTime() - new Date(a.repairDate).getTime()
      );
    },

    getPartPurchaseRecords: (partId: string): PartPurchaseRecord[] => {
      const { stockLogs } = get();
      return stockLogs
        .filter(
          (log) =>
            log.partId === partId &&
            log.type === '入库' &&
            (log.reason === '采购入库' || log.purchasePrice !== undefined)
        )
        .map((log) => ({
          id: log.id,
          partId: log.partId,
          quantity: log.quantity,
          purchasePrice: log.purchasePrice || 0,
          supplier: log.supplier,
          purchaseOrderNo: log.purchaseOrderNo,
          createdAt: log.createdAt,
        }))
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    },

    getUnpaidOrders: (filters?) => {
      let orders = get().repairOrders.filter((o) => o.status === '待付款');

      if (filters?.plateNumber) {
        orders = orders.filter((o) =>
          o.plateNumber.toLowerCase().includes(filters.plateNumber!.toLowerCase())
        );
      }
      if (filters?.ownerName) {
        orders = orders.filter((o) =>
          (o.ownerName || '').toLowerCase().includes(filters.ownerName!.toLowerCase())
        );
      }
      if (filters?.month) {
        const [year, month] = filters.month.split('-').map(Number);
        orders = orders.filter((o) => {
          const d = new Date(o.repairDate);
          return d.getFullYear() === year && d.getMonth() === month - 1;
        });
      }

      return orders.sort(
        (a, b) => new Date(a.repairDate).getTime() - new Date(b.repairDate).getTime()
      );
    },

    getPaymentRecords: (filters?) => {
      let records = [...get().paymentRecords];
      if (filters?.year !== undefined && filters?.month !== undefined) {
        records = records.filter((r) => {
          const d = new Date(r.createdAt);
          return d.getFullYear() === filters.year && d.getMonth() === filters.month! - 1;
        });
      }
      if (filters?.method) {
        records = records.filter((r) => r.method === filters!.method);
      }
      return records.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    },

    getSupplierStats: (): SupplierStats[] => {
      const { stockLogs } = get();
      const supplierMap = new Map<string, SupplierStats>();

      stockLogs
        .filter(
          (log) =>
            log.type === '入库' &&
            log.supplier &&
            (log.reason === '采购入库' || log.purchasePrice !== undefined)
        )
        .forEach((log) => {
          const supplier = log.supplier!;
          const existing = supplierMap.get(supplier) || {
            supplier,
            totalPurchaseAmount: 0,
            purchaseCount: 0,
            parts: [],
          };

          const amount = (log.purchasePrice || 0) * log.quantity;
          existing.totalPurchaseAmount += amount;
          existing.purchaseCount += 1;

          const partIndex = existing.parts.findIndex((p) => p.partId === log.partId);
          if (partIndex >= 0) {
            existing.parts[partIndex].quantity += log.quantity;
            existing.parts[partIndex].amount += amount;
          } else {
            existing.parts.push({
              partId: log.partId,
              name: log.partName || '',
              spec: log.partSpec || '',
              quantity: log.quantity,
              amount,
            });
          }

          supplierMap.set(supplier, existing);
        });

      return Array.from(supplierMap.values()).sort(
        (a, b) => b.totalPurchaseAmount - a.totalPurchaseAmount
      );
    },

    getSupplierList: () => {
      const { stockLogs } = get();
      const suppliers = new Set<string>();
      stockLogs
        .filter((log) => log.type === '入库' && log.supplier)
        .forEach((log) => suppliers.add(log.supplier!));
      return Array.from(suppliers).sort();
    },

    getMonthlyStats: (year: number, month: number) => {
      const { repairOrders, parts, paymentRecords } = get();
      const monthOrders = repairOrders.filter((order) => {
        if (order.status === '已作废') return false;
        const date = new Date(order.repairDate);
        return date.getFullYear() === year && date.getMonth() === month - 1;
      });

      const totalRevenue = monthOrders.reduce(
        (sum, order) => sum + order.totalAmount,
        0
      );

      const paidRevenue = monthOrders
        .filter((o) => o.status === '已完成')
        .reduce((sum, order) => sum + order.totalAmount, 0);
      const unpaidRevenue = monthOrders
        .filter((o) => o.status === '待付款')
        .reduce((sum, order) => sum + order.totalAmount, 0);

      const paymentMethodMap = new Map<PaymentMethod, number>();
      const monthPayments = paymentRecords.filter((r) => {
        const d = new Date(r.createdAt);
        return d.getFullYear() === year && d.getMonth() === month - 1;
      });
      monthPayments.forEach((r) => {
        const current = paymentMethodMap.get(r.method) || 0;
        paymentMethodMap.set(r.method, current + r.amount);
      });
      const paymentMethodStats = Array.from(paymentMethodMap.entries())
        .map(([method, amount]) => ({ method, amount }))
        .sort((a, b) => b.amount - a.amount);

      const faultTypeMap = new Map<string, number>();
      monthOrders.forEach((order) => {
        const count = faultTypeMap.get(order.faultType) || 0;
        faultTypeMap.set(order.faultType, count + 1);
      });
      const faultTypeStats = Array.from(faultTypeMap.entries())
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count);

      const partUsageMap = new Map<
        string,
        { partId: string; name: string; spec: string; quantity: number; amount: number }
      >();
      let totalPartCost = 0;
      monthOrders.forEach((order) => {
        order.items.forEach((item) => {
          const key = `${item.partId}`;
          const existing = partUsageMap.get(key) || {
            partId: item.partId,
            name: item.partName,
            spec: item.partSpec,
            quantity: 0,
            amount: 0,
          };
          partUsageMap.set(key, {
            ...existing,
            quantity: existing.quantity + item.quantity,
            amount: existing.amount + item.subtotal,
          });
          const part = parts.find((p) => p.id === item.partId);
          if (part) {
            totalPartCost += part.costPrice * item.quantity;
          }
        });
      });
      const partUsageStats = Array.from(partUsageMap.values()).sort(
        (a, b) => b.quantity - a.quantity
      );

      const dailyRevenueMap = new Map<string, number>();
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        dailyRevenueMap.set(dateStr, 0);
      }
      monthOrders.forEach((order) => {
        const date = new Date(order.repairDate);
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        const current = dailyRevenueMap.get(dateStr) || 0;
        dailyRevenueMap.set(dateStr, current + order.totalAmount);
      });
      const dailyRevenue = Array.from(dailyRevenueMap.entries()).map(
        ([date, revenue]) => ({ date, revenue })
      );

      const grossProfit = totalRevenue - totalPartCost;

      return {
        totalRevenue,
        totalPartCost,
        grossProfit,
        paidRevenue,
        unpaidRevenue,
        paymentMethodStats,
        faultTypeStats,
        partUsageStats,
        dailyRevenue,
      };
    },
  };
});
