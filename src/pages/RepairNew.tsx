import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  AlertTriangle,
  History,
  Save,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { RepairOrder, RepairItem } from '@/types';

const FAULT_TYPES = [
  '刹车系统',
  '发动机',
  '保养',
  '轮胎',
  '电气',
  '空调',
  '其他',
];

interface PartLine {
  lineId: string;
  partId: string;
  partName: string;
  partSpec: string;
  partUnit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export default function RepairNew() {
  const navigate = useNavigate();
  const { parts, addRepairOrder, getVehicleByPlate, getRepairOrdersByPlate } =
    useStore();

  const [plateNumber, setPlateNumber] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [faultType, setFaultType] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [laborFee, setLaborFee] = useState(0);

  const [partLines, setPartLines] = useState<PartLine[]>([]);
  const [plateDebounced, setPlateDebounced] = useState('');

  const historicalOrders = useMemo(() => {
    if (!plateDebounced.trim()) return [];
    return getRepairOrdersByPlate(plateDebounced.trim());
  }, [plateDebounced, getRepairOrdersByPlate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = plateNumber.trim();
      setPlateDebounced(trimmed);
      if (trimmed) {
        const vehicle = getVehicleByPlate(trimmed);
        if (vehicle) {
          setOwnerPhone(vehicle.ownerPhone);
          if (vehicle.ownerName) setOwnerName(vehicle.ownerName);
        }
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [plateNumber, getVehicleByPlate]);

  const partsTotal = useMemo(() => {
    return partLines.reduce((sum, line) => sum + line.subtotal, 0);
  }, [partLines]);

  const totalAmount = useMemo(() => {
    return partsTotal + Number(laborFee || 0);
  }, [partsTotal, laborFee]);

  const addLine = () => {
    setPartLines((prev) => [
      ...prev,
      {
        lineId: generateId(),
        partId: '',
        partName: '',
        partSpec: '',
        partUnit: '',
        quantity: 1,
        unitPrice: 0,
        subtotal: 0,
      },
    ]);
  };

  const removeLine = (lineId: string) => {
    setPartLines((prev) => prev.filter((l) => l.lineId !== lineId));
  };

  const updateLine = (
    lineId: string,
    field: keyof PartLine,
    value: string | number
  ) => {
    setPartLines((prev) =>
      prev.map((line) => {
        if (line.lineId !== lineId) return line;

        if (field === 'partId') {
          const part = parts.find((p) => p.id === value);
          if (part) {
            const qty = line.quantity;
            return {
              ...line,
              partId: part.id,
              partName: part.name,
              partSpec: part.spec,
              partUnit: part.unit,
              unitPrice: part.salePrice,
              subtotal: qty * part.salePrice,
            };
          }
          return line;
        }

        const newLine = { ...line, [field]: value } as PartLine;
        if (field === 'quantity' || field === 'unitPrice') {
          newLine.subtotal =
            Number(newLine.quantity || 0) * Number(newLine.unitPrice || 0);
        }
        return newLine;
      })
    );
  };

  const getPartStock = (partId: string) => {
    const part = parts.find((p) => p.id === partId);
    return part ? part.stock : 0;
  };

  const getPartTotalQuantity = (partId: string) => {
    return partLines
      .filter((l) => l.partId === partId)
      .reduce((sum, l) => sum + l.quantity, 0);
  };

  const isStockInsufficient = (line: PartLine) => {
    if (!line.partId) return false;
    const stock = getPartStock(line.partId);
    const totalQty = getPartTotalQuantity(line.partId);
    return totalQty > stock;
  };

  const hasDuplicateParts = () => {
    const partIdSet = new Set<string>();
    for (const line of partLines) {
      if (!line.partId) continue;
      if (partIdSet.has(line.partId)) {
        return true;
      }
      partIdSet.add(line.partId);
    }
    return false;
  };

  const getDuplicatePartNames = () => {
    const partIdCount = new Map<string, number>();
    partLines.forEach((line) => {
      if (!line.partId) return;
      partIdCount.set(line.partId, (partIdCount.get(line.partId) || 0) + 1);
    });
    const duplicates: string[] = [];
    partIdCount.forEach((count, partId) => {
      if (count > 1) {
        const part = parts.find((p) => p.id === partId);
        if (part) duplicates.push(part.name);
      }
    });
    return duplicates;
  };

  const handleSubmit = () => {
    if (!plateNumber.trim()) {
      alert('请输入车牌号');
      return;
    }
    if (!ownerPhone.trim()) {
      alert('请输入车主电话');
      return;
    }
    if (!faultType) {
      alert('请选择故障类型');
      return;
    }
    if (partLines.some((l) => !l.partId || l.quantity <= 0)) {
      alert('请完善配件信息');
      return;
    }
    if (partLines.some(isStockInsufficient)) {
      alert('存在库存不足的配件，请调整数量');
      return;
    }
    if (hasDuplicateParts()) {
      const duplicateNames = getDuplicatePartNames();
      const confirmed = window.confirm(
        `警告：以下配件被多次选择：${duplicateNames.join('、')}。是否继续保存？`
      );
      if (!confirmed) return;
    }

    const orderId = generateId();
    const now = new Date().toISOString();

    const items: RepairItem[] = partLines.map((line) => ({
      id: generateId(),
      repairOrderId: orderId,
      partId: line.partId,
      partName: line.partName,
      partSpec: line.partSpec,
      partUnit: line.partUnit,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      subtotal: line.subtotal,
    }));

    const order: RepairOrder = {
      id: orderId,
      vehicleId: '',
      plateNumber: plateNumber.trim(),
      ownerPhone: ownerPhone.trim(),
      ownerName: ownerName.trim() || undefined,
      faultDescription,
      faultType,
      laborFee: Number(laborFee || 0),
      totalAmount,
      status: '待付款',
      repairDate: now,
      createdAt: now,
      printCount: 0,
      items,
    };

    addRepairOrder(order);
    navigate('/repairs');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/repairs')}
            className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            返回列表
          </button>
          <h1 className="text-2xl font-bold text-gray-900">新增维修单</h1>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              车辆信息
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  车牌号 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  placeholder="请输入车牌号"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  车主电话 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="请输入车主电话"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  车主姓名
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="请输入车主姓名"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {historicalOrders.length > 0 && (
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2 text-blue-700 font-medium mb-3">
                  <History className="w-4 h-4" />
                  该车辆历史维修记录（{historicalOrders.length}条）
                </div>
                <div className="space-y-2">
                  {historicalOrders.slice(0, 3).map((order) => (
                    <div
                      key={order.id}
                      className="text-sm text-gray-700 flex justify-between bg-white px-3 py-2 rounded"
                    >
                      <span>
                        {new Date(order.repairDate).toLocaleDateString('zh-CN')}
                      </span>
                      <span className="font-medium">{order.faultType}</span>
                      <span>¥{order.totalAmount.toFixed(2)}</span>
                      <span
                        className={
                          order.status === '已完成'
                            ? 'text-green-600'
                            : 'text-orange-600'
                        }
                      >
                        {order.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              维修信息
            </h2>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  故障类型 <span className="text-red-500">*</span>
                </label>
                <select
                  value={faultType}
                  onChange={(e) => setFaultType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value="">请选择故障类型</option>
                  {FAULT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  故障描述
                </label>
                <textarea
                  value={faultDescription}
                  onChange={(e) => setFaultDescription(e.target.value)}
                  placeholder="请描述故障现象"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">配件明细</h2>
              <button
                onClick={addLine}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                <Plus className="w-4 h-4" />
                添加配件
              </button>
            </div>

            {partLines.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                暂无配件，点击"添加配件"开始
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        配件选择
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        规格
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        单位
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        库存
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        数量
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        单价
                      </th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600">
                        小计
                      </th>
                      <th className="px-3 py-2.5 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {partLines.map((line) => (
                      <tr key={line.lineId}>
                        <td className="px-3 py-2.5">
                          <select
                            value={line.partId}
                            onChange={(e) =>
                              updateLine(line.lineId, 'partId', e.target.value)
                            }
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                          >
                            <option value="">请选择</option>
                            {parts.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 text-sm text-gray-600">
                          {line.partSpec || '-'}
                        </td>
                        <td className="px-3 py-2.5 text-sm text-gray-600">
                          {line.partUnit || '-'}
                        </td>
                        <td className="px-3 py-2.5 text-sm">
                          {line.partId ? (
                            <span
                              className={
                                isStockInsufficient(line)
                                  ? 'text-red-600 font-medium'
                                  : 'text-gray-700'
                              }
                            >
                              {getPartStock(line.partId)}
                            </span>
                          ) : (
                            '-'
                          )}
                          {isStockInsufficient(line) && (
                            <div className="flex items-center gap-1 text-red-600 text-xs mt-0.5">
                              <AlertTriangle className="w-3 h-3" />
                              库存不足
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(
                                line.lineId,
                                'quantity',
                                Number(e.target.value)
                              )
                            }
                            className="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(
                                line.lineId,
                                'unitPrice',
                                Number(e.target.value)
                              )
                            }
                            className="w-24 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-sm font-medium text-gray-900">
                          ¥{line.subtotal.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            onClick={() => removeLine(line.lineId)}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">
                  工时费 (¥)
                </label>
                <input
                  type="number"
                  min={0}
                  value={laborFee}
                  onChange={(e) => setLaborFee(Number(e.target.value))}
                  className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex flex-col items-end gap-1">
                <div className="text-sm text-gray-600">
                  配件总金额:{' '}
                  <span className="font-medium text-gray-900">
                    ¥{partsTotal.toFixed(2)}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  工时费:{' '}
                  <span className="font-medium text-gray-900">
                    ¥{Number(laborFee || 0).toFixed(2)}
                  </span>
                </div>
                <div className="text-lg font-bold text-gray-900">
                  总金额: ¥{totalAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <Save className="w-4 h-4" />
              保存维修单
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
