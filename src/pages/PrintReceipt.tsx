import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import RepairReceipt from '@/components/RepairReceipt';

export default function PrintReceipt() {
  const { id } = useParams<{ id: string }>();
  const { repairOrders, vehicles, incrementPrintCount } = useStore();

  const order = useMemo(() => {
    if (!id) return null;
    const repairOrder = repairOrders.find((o) => o.id === id);
    if (!repairOrder) return null;

    const vehicle = vehicles.find((v) => v.id === repairOrder.vehicleId);

    return {
      ...repairOrder,
      ownerName: vehicle?.ownerName || repairOrder.ownerName,
      orderNo: repairOrder.id,
    };
  }, [id, repairOrders, vehicles]);

  useEffect(() => {
    if (id) {
      incrementPrintCount(id);
    }
  }, [id, incrementPrintCount]);

  useEffect(() => {
    if (order) {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [order]);

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-xl text-gray-500">未找到该维修单</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center py-8">
      <RepairReceipt repairOrder={order} />
    </div>
  );
}
