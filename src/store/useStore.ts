import { create } from 'zustand';
import { Part, RepairOrder, Vehicle, StockLog, MonthlyStats, PartUsageDetail } from '@/types';
import { mockData } from '@/data/mockData';

interface AppState {
  parts: Part[];
  repairOrders: RepairOrder[];
  vehicles: Vehicle[];
  stockLogs: StockLog[];
  addRepairOrder: (order: RepairOrder) => void;
  updateRepairOrderStatus: (orderId: string, status: '已完成' | '待付款') => void;
  addPart: (part: Part) => void;
  updatePart: (part: Part) => void;
  stockIn: (partId: string, quantity: number, reason: string) => void;
  getVehicleByPlate: (plate: string) => Vehicle | undefined;
  getRepairOrdersByPlate: (plate: string) => RepairOrder[];
  getLowStockParts: () => Part[];
  getMonthlyStats: (year: number, month: number) => MonthlyStats;
  getPartUsageDetails: (partId: string, year: number, month: number) => PartUsageDetail[];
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
  const initialData = loadFromStorage() || mockData;

  return {
    parts: initialData.parts,
    repairOrders: initialData.repairOrders,
    vehicles: initialData.vehicles,
    stockLogs: initialData.stockLogs,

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
        repairOrders: [...get().repairOrders, order],
        parts: updatedParts,
        stockLogs: [...stockLogs, ...newStockLogs],
      };
      set(newState);
      saveToStorage(get());
    },

    updateRepairOrderStatus: (orderId: string, status: '已完成' | '待付款') => {
      const { repairOrders } = get();
      const updatedOrders = repairOrders.map((order) => {
        if (order.id === orderId) {
          return {
            ...order,
            status,
            paidAt: status === '已完成' ? new Date().toISOString() : undefined,
          };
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

    stockIn: (partId: string, quantity: number, reason: string) => {
      const { parts, stockLogs } = get();
      const part = parts.find((p) => p.id === partId);
      if (!part) return;

      const updatedPart = {
        ...part,
        stock: part.stock + quantity,
        updatedAt: new Date().toISOString(),
      };

      const newLog: StockLog = {
        id: generateId(),
        partId,
        partName: part.name,
        partSpec: part.spec,
        type: '入库',
        quantity,
        reason,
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
      const details: PartUsageDetail[] = [];

      repairOrders.forEach((order) => {
        const date = new Date(order.repairDate);
        if (date.getFullYear() !== year || date.getMonth() !== month - 1) return;

        order.items.forEach((item) => {
          if (item.partId === partId) {
            details.push({
              repairOrderId: order.id,
              plateNumber: order.plateNumber,
              repairDate: order.repairDate,
              quantity: item.quantity,
              amount: item.subtotal,
            });
          }
        });
      });

      return details.sort(
        (a, b) => new Date(b.repairDate).getTime() - new Date(a.repairDate).getTime()
      );
    },

    getMonthlyStats: (year: number, month: number) => {
      const { repairOrders, parts } = get();
      const monthOrders = repairOrders.filter((order) => {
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
        faultTypeStats,
        partUsageStats,
        dailyRevenue,
      };
    },
  };
});
