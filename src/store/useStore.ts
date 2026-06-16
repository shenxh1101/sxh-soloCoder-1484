import { create } from 'zustand';
import {
  Part,
  RepairOrder,
  Vehicle,
  StockLog,
  MonthlyStats,
  PartUsageDetail,
  PartPurchaseRecord,
  RepairItem,
  PaymentRecord,
  PaymentMethod,
  PurchaseOrder,
  PurchaseOrderItem,
  SupplierStats,
  SupplierMonthStats,
  ReconciliationStats,
  PurchasePaymentStatus,
} from '@/types';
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
  addPurchaseOrder: (order: Omit<PurchaseOrder, 'id' | 'status' | 'paymentStatus' | 'paidAmount' | 'createdAt' | 'updatedAt'>) => void;
  updatePurchaseOrder: (orderId: string, updates: Partial<PurchaseOrder>) => void;
  receivePurchaseOrderItem: (orderId: string, itemId: string, quantity: number) => void;
  updatePurchasePayment: (orderId: string, amount: number, method: PaymentMethod, note?: string) => void;
  voidPurchaseOrder: (orderId: string, reason: string) => void;
  getPurchaseOrderById: (orderId: string) => PurchaseOrder | undefined;
  recordPrint: (orderId: string) => { printCount: number; isFirstPrint: boolean };
  getVehicleByPlate: (plate: string) => Vehicle | undefined;
  getRepairOrdersByPlate: (plate: string) => RepairOrder[];
  getLowStockParts: () => Part[];
  getMonthlyStats: (year: number, month: number) => MonthlyStats;
  getPartUsageDetails: (partId: string, year: number, month: number) => PartUsageDetail[];
  getPartPurchaseRecords: (partId: string) => PartPurchaseRecord[];
  getUnpaidOrders: (filters?: { plateNumber?: string; ownerName?: string; month?: string }) => RepairOrder[];
  getPaymentRecords: (filters?: {
    year?: number;
    month?: number;
    method?: PaymentMethod;
    plateNumber?: string;
    ownerName?: string;
    startDate?: string;
    endDate?: string;
  }) => PaymentRecord[];
  getSupplierStats: () => SupplierStats[];
  getSupplierDetail: (supplier: string) => SupplierStats | null;
  getSupplierList: () => string[];
  getReconciliationStats: (year: number, month: number) => ReconciliationStats;
  getMonthlyReconciliationList: (year: number) => ReconciliationStats[];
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

const getMonthKey = (dateStr: string) => {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const updatePurchaseOrderStatus = (order: PurchaseOrder): PurchaseOrder => {
  const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const receivedQty = order.items.reduce((sum, item) => sum + item.receivedQuantity, 0);

  let status: PurchaseOrder['status'] = '待入库';
  if (receivedQty === 0) {
    status = '待入库';
  } else if (receivedQty < totalQty) {
    status = '部分入库';
  } else if (receivedQty >= totalQty) {
    status = '已入库';
  }

  let paymentStatus: PurchasePaymentStatus = '未付款';
  if (order.paidAmount <= 0) {
    paymentStatus = '未付款';
  } else if (order.paidAmount < order.totalAmount) {
    paymentStatus = '部分付款';
  } else {
    paymentStatus = '已付款';
  }

  return { ...order, status, paymentStatus };
};

export const useStore = create<AppState>((set, get) => {
  const initialData = loadFromStorage() || { ...mockData, paymentRecords: [], purchaseOrders: [] };

  return {
    parts: initialData.parts,
    repairOrders: initialData.repairOrders.map((o: RepairOrder) => ({
      ...o,
      printCount: o.printCount || 0,
      lastPrintedAt: o.lastPrintedAt,
    })),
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

    recordPrint: (orderId: string) => {
      const { repairOrders } = get();
      const order = repairOrders.find((o) => o.id === orderId);
      if (!order) return { printCount: 0, isFirstPrint: false };

      const now = Date.now();
      const lastPrinted = order.lastPrintedAt ? new Date(order.lastPrintedAt).getTime() : 0;
      const isFirstPrint = order.printCount === 0;

      if (now - lastPrinted > 60000) {
        const updatedOrders = repairOrders.map((o) => {
          if (o.id === orderId) {
            return {
              ...o,
              printCount: (o.printCount || 0) + 1,
              lastPrintedAt: new Date(now).toISOString(),
            };
          }
          return o;
        });
        set({ repairOrders: updatedOrders });
        saveToStorage(get());
        return { printCount: order.printCount + 1, isFirstPrint };
      }

      return { printCount: order.printCount, isFirstPrint };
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

    addPurchaseOrder: (orderData) => {
      const now = new Date().toISOString();
      const orderId = generateId();

      const items: PurchaseOrderItem[] = orderData.items.map((item) => ({
        ...item,
        id: generateId(),
        purchaseOrderId: orderId,
        receivedQuantity: 0,
      }));

      const newOrder: PurchaseOrder = {
        id: orderId,
        supplier: orderData.supplier,
        purchaseOrderNo: orderData.purchaseOrderNo,
        purchaseDate: orderData.purchaseDate,
        totalAmount: orderData.totalAmount,
        paidAmount: 0,
        status: '待入库',
        paymentStatus: '未付款',
        note: orderData.note,
        items,
        createdAt: now,
        updatedAt: now,
      };

      set({ purchaseOrders: [...get().purchaseOrders, newOrder] });
      saveToStorage(get());
    },

    updatePurchaseOrder: (orderId, updates) => {
      const { purchaseOrders } = get();
      const now = new Date().toISOString();

      const updatedOrders = purchaseOrders.map((order) => {
        if (order.id === orderId) {
          let updated = { ...order, ...updates, updatedAt: now };
          if (updates.items) {
            const totalAmount = updates.items.reduce((sum, item) => sum + item.subtotal, 0);
            updated.totalAmount = totalAmount;
          }
          return updatePurchaseOrderStatus(updated);
        }
        return order;
      });

      set({ purchaseOrders: updatedOrders });
      saveToStorage(get());
    },

    receivePurchaseOrderItem: (orderId, itemId, quantity) => {
      const { purchaseOrders, parts, stockLogs } = get();
      const order = purchaseOrders.find((o) => o.id === orderId);
      if (!order || order.status === '已作废') return;

      const item = order.items.find((i) => i.id === itemId);
      if (!item) return;

      const remainingQty = item.quantity - item.receivedQuantity;
      const receiveQty = Math.min(quantity, remainingQty);
      if (receiveQty <= 0) return;

      const part = parts.find((p) => p.id === item.partId);

      const newLog: StockLog = {
        id: generateId(),
        partId: item.partId,
        partName: item.partName,
        partSpec: item.partSpec,
        type: '入库',
        quantity: receiveQty,
        reason: '采购入库',
        supplier: order.supplier,
        purchaseOrderNo: order.purchaseOrderNo,
        purchasePrice: item.purchasePrice,
        purchaseOrderId: orderId,
        createdAt: new Date().toISOString(),
      };

      const updatedParts = parts.map((p) => {
        if (p.id === item.partId) {
          return {
            ...p,
            stock: p.stock + receiveQty,
            costPrice: item.purchasePrice,
            updatedAt: new Date().toISOString(),
          };
        }
        return p;
      });

      const updatedItems = order.items.map((i) => {
        if (i.id === itemId) {
          return { ...i, receivedQuantity: i.receivedQuantity + receiveQty };
        }
        return i;
      });

      const updatedOrder = updatePurchaseOrderStatus({
        ...order,
        items: updatedItems,
        updatedAt: new Date().toISOString(),
      });

      const updatedOrders = purchaseOrders.map((o) => (o.id === orderId ? updatedOrder : o));

      set({
        purchaseOrders: updatedOrders,
        parts: updatedParts,
        stockLogs: [...stockLogs, newLog],
      });
      saveToStorage(get());
    },

    updatePurchasePayment: (orderId, amount, method, note) => {
      const { purchaseOrders, paymentRecords } = get();
      const order = purchaseOrders.find((o) => o.id === orderId);
      if (!order || order.status === '已作废') return;

      const now = new Date().toISOString();
      const newPaidAmount = Math.min(order.paidAmount + amount, order.totalAmount);

      const updatedOrder = updatePurchaseOrderStatus({
        ...order,
        paidAmount: newPaidAmount,
        updatedAt: now,
      });

      const updatedOrders = purchaseOrders.map((o) => (o.id === orderId ? updatedOrder : o));

      const newPaymentRecord: PaymentRecord = {
        id: generateId(),
        repairOrderId: `purchase-${orderId}`,
        plateNumber: order.purchaseOrderNo,
        ownerName: order.supplier,
        amount,
        method,
        note: note || `采购付款: ${order.purchaseOrderNo}`,
        createdAt: now,
      };

      set({
        purchaseOrders: updatedOrders,
        paymentRecords: [...paymentRecords, newPaymentRecord],
      });
      saveToStorage(get());
    },

    voidPurchaseOrder: (orderId, reason) => {
      const { purchaseOrders, parts, stockLogs } = get();
      const order = purchaseOrders.find((o) => o.id === orderId);
      if (!order || order.status === '已作废') return;

      const reversalLogs: StockLog[] = [];
      const updatedParts = [...parts];

      order.items.forEach((item) => {
        if (item.receivedQuantity > 0) {
          const partIndex = updatedParts.findIndex((p) => p.id === item.partId);
          if (partIndex >= 0) {
            updatedParts[partIndex] = {
              ...updatedParts[partIndex],
              stock: Math.max(0, updatedParts[partIndex].stock - item.receivedQuantity),
              updatedAt: new Date().toISOString(),
            };
          }

          reversalLogs.push({
            id: generateId(),
            partId: item.partId,
            partName: item.partName,
            partSpec: item.partSpec,
            type: '出库',
            quantity: item.receivedQuantity,
            reason: `采购单作废冲正: ${reason}`,
            supplier: order.supplier,
            purchaseOrderNo: order.purchaseOrderNo,
            purchaseOrderId: orderId,
            createdAt: new Date().toISOString(),
          });
        }
      });

      const voidedOrder: PurchaseOrder = {
        ...order,
        status: '已作废',
        note: order.note ? `${order.note} | 作废原因: ${reason}` : `作废原因: ${reason}`,
        updatedAt: new Date().toISOString(),
      };

      const updatedOrders = purchaseOrders.map((o) => (o.id === orderId ? voidedOrder : o));

      set({
        purchaseOrders: updatedOrders,
        parts: updatedParts,
        stockLogs: [...stockLogs, ...reversalLogs],
      });
      saveToStorage(get());
    },

    getPurchaseOrderById: (orderId) => {
      return get().purchaseOrders.find((o) => o.id === orderId);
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
      if (filters?.plateNumber) {
        records = records.filter((r) =>
          r.plateNumber.toLowerCase().includes(filters!.plateNumber!.toLowerCase())
        );
      }
      if (filters?.ownerName) {
        records = records.filter((r) =>
          (r.ownerName || '').toLowerCase().includes(filters!.ownerName!.toLowerCase())
        );
      }
      if (filters?.startDate) {
        records = records.filter((r) => r.createdAt >= filters!.startDate!);
      }
      if (filters?.endDate) {
        records = records.filter((r) => r.createdAt <= filters!.endDate! + 'T23:59:59');
      }
      return records.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    },

    getSupplierList: () => {
      const { stockLogs, purchaseOrders } = get();
      const suppliers = new Set<string>();
      stockLogs
        .filter((log) => log.type === '入库' && log.supplier)
        .forEach((log) => suppliers.add(log.supplier!));
      purchaseOrders
        .filter((o) => o.status !== '已作废')
        .forEach((o) => suppliers.add(o.supplier));
      return Array.from(suppliers).sort();
    },

    getSupplierStats: (): SupplierStats[] => {
      const supplierList = get().getSupplierList();
      return supplierList
        .map((supplier) => get().getSupplierDetail(supplier)!)
        .filter(Boolean)
        .sort((a, b) => b.totalPurchaseAmount - a.totalPurchaseAmount);
    },

    getSupplierDetail: (supplierName): SupplierStats | null => {
      const { purchaseOrders, stockLogs } = get();

      const supplierOrders = purchaseOrders.filter(
        (o) => o.supplier === supplierName && o.status !== '已作废'
      );

      if (supplierOrders.length === 0) {
        const supplierLogs = stockLogs.filter(
          (log) =>
            log.type === '入库' &&
            log.supplier === supplierName &&
            (log.reason === '采购入库' || log.purchasePrice !== undefined)
        );
        if (supplierLogs.length === 0) return null;
      }

      const totalPurchaseAmount = supplierOrders.reduce(
        (sum, o) => sum + o.totalAmount,
        0
      );
      const totalPaidAmount = supplierOrders.reduce(
        (sum, o) => sum + o.paidAmount,
        0
      );
      const totalUnpaidAmount = totalPurchaseAmount - totalPaidAmount;

      const monthStatsMap = new Map<string, SupplierMonthStats>();
      const partsMap = new Map<string, {
        partId: string;
        name: string;
        spec: string;
        quantity: number;
        amount: number;
        lastPurchase: string;
      }>();

      supplierOrders.forEach((order) => {
        const monthKey = getMonthKey(order.purchaseDate);
        const monthStat = monthStatsMap.get(monthKey) || {
          month: monthKey,
          purchaseAmount: 0,
          paidAmount: 0,
          unpaidAmount: 0,
        };
        monthStat.purchaseAmount += order.totalAmount;
        monthStat.paidAmount += order.paidAmount;
        monthStat.unpaidAmount += order.totalAmount - order.paidAmount;
        monthStatsMap.set(monthKey, monthStat);

        order.items.forEach((item) => {
          const existing = partsMap.get(item.partId) || {
            partId: item.partId,
            name: item.partName,
            spec: item.partSpec,
            quantity: 0,
            amount: 0,
            lastPurchase: order.purchaseDate,
          };
          existing.quantity += item.quantity;
          existing.amount += item.subtotal;
          if (order.purchaseDate > existing.lastPurchase) {
            existing.lastPurchase = order.purchaseDate;
          }
          partsMap.set(item.partId, existing);
        });
      });

      const monthStats = Array.from(monthStatsMap.values()).sort(
        (a, b) => b.month.localeCompare(a.month)
      );

      const recentParts = Array.from(partsMap.values())
        .sort((a, b) => b.lastPurchase.localeCompare(a.lastPurchase))
        .slice(0, 10);

      return {
        supplier: supplierName,
        totalPurchaseAmount,
        totalPaidAmount,
        totalUnpaidAmount,
        purchaseCount: supplierOrders.length,
        monthStats,
        recentParts,
      };
    },

    getReconciliationStats: (year: number, month: number): ReconciliationStats => {
      const { repairOrders, purchaseOrders, parts, stockLogs } = get();

      const monthOrders = repairOrders.filter((order) => {
        if (order.status === '已作废') return false;
        const date = new Date(order.repairDate);
        return date.getFullYear() === year && date.getMonth() === month - 1;
      });

      const repairOutAmount = monthOrders.reduce(
        (sum, o) => sum + o.items.reduce((s, i) => s + i.subtotal, 0),
        0
      );

      let repairOutCost = 0;
      monthOrders.forEach((order) => {
        order.items.forEach((item) => {
          const part = parts.find((p) => p.id === item.partId);
          repairOutCost += (part?.costPrice || 0) * item.quantity;
        });
      });

      const monthPurchaseOrders = purchaseOrders.filter((order) => {
        if (order.status === '已作废') return false;
        const date = new Date(order.purchaseDate);
        return date.getFullYear() === year && date.getMonth() === month - 1;
      });

      const purchaseInAmount = monthPurchaseOrders.reduce(
        (sum, o) => sum + o.items.reduce((s, i) => s + i.purchasePrice * i.receivedQuantity, 0),
        0
      );

      const totalRevenue = monthOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const paidRevenue = monthOrders
        .filter((o) => o.status === '已完成')
        .reduce((sum, o) => sum + o.totalAmount, 0);
      const unpaidRevenue = totalRevenue - paidRevenue;

      const monthLogs = stockLogs.filter((log) => {
        const date = new Date(log.createdAt);
        return date.getFullYear() === year && date.getMonth() === month - 1;
      });

      let stockChange = 0;
      monthLogs.forEach((log) => {
        if (log.type === '入库') {
          stockChange += (log.purchasePrice || 0) * log.quantity;
        } else {
          const part = parts.find((p) => p.id === log.partId);
          stockChange -= (part?.costPrice || 0) * log.quantity;
        }
      });

      const grossProfit = totalRevenue - repairOutCost;

      return {
        month: `${year}-${String(month).padStart(2, '0')}`,
        repairOutAmount,
        repairOutCost,
        purchaseInAmount,
        totalRevenue,
        paidRevenue,
        unpaidRevenue,
        stockChange,
        grossProfit,
      };
    },

    getMonthlyReconciliationList: (year: number): ReconciliationStats[] => {
      const list: ReconciliationStats[] = [];
      for (let month = 1; month <= 12; month++) {
        list.push(get().getReconciliationStats(year, month));
      }
      return list;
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
