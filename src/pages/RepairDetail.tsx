import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Edit2, Trash2, Printer, X, Save } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { formatDate } from '@/utils/format';
import type { RepairItem, PaymentMethod } from '@/types';

const FAULT_TYPES = [
  '刹车系统',
  '发动机',
  '保养',
  '轮胎',
  '电气',
  '空调',
  '其他',
];

const PAYMENT_METHODS: PaymentMethod[] = ['现金', '微信', '支付宝', '银行卡', '挂账'];

export default function RepairDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { repairOrders, parts, updateRepairOrderStatus, voidRepairOrder, updateRepairOrder, incrementPrintCount } = useStore();

  const [isEditing, setIsEditing] = useState(false);
  const [showVoidDialog, setShowVoidDialog] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('现金');
  const [paymentNote, setPaymentNote] = useState('');

  const [editFaultType, setEditFaultType] = useState('');
  const [editFaultDescription, setEditFaultDescription] = useState('');
  const [editLaborFee, setEditLaborFee] = useState(0);
  const [editItems, setEditItems] = useState<RepairItem[]>([]);

  const order = useMemo(() => {
    return repairOrders.find((o) => o.id === id);
  }, [repairOrders, id]);

  const isVoided = order?.status === '已作废';

  const originalPartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!order) return map;
    order.items.forEach((item) => {
      const current = map.get(item.partId) || 0;
      map.set(item.partId, current + item.quantity);
    });
    return map;
  }, [order]);

  const editPartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    editItems.forEach((item) => {
      const current = map.get(item.partId) || 0;
      map.set(item.partId, current + item.quantity);
    });
    return map;
  }, [editItems]);

  const getAvailableStock = (partId: string) => {
    const part = parts.find((p) => p.id === partId);
    if (!part) return 0;
    const originalQty = originalPartQtyMap.get(partId) || 0;
    const newTotalQty = editPartQtyMap.get(partId) || 0;
    if (newTotalQty > 0) {
      return part.stock + originalQty - newTotalQty;
    }
    return part.stock;
  };

  const isStockInsufficient = (partId: string) => {
    const available = getAvailableStock(partId);
    return available < 0;
  };

  const hasAnyStockInsufficient = useMemo(() => {
    const partIds = new Set(editItems.map((item) => item.partId));
    for (const partId of partIds) {
      const part = parts.find((p) => p.id === partId);
      if (!part) continue;
      const originalQty = originalPartQtyMap.get(partId) || 0;
      const newTotalQty = editPartQtyMap.get(partId) || 0;
      let available: number;
      if (newTotalQty > 0) {
        available = part.stock + originalQty - newTotalQty;
      } else {
        available = part.stock;
      }
      if (available < 0) {
        return true;
      }
    }
    return false;
  }, [editItems, parts, originalPartQtyMap, editPartQtyMap]);

  const startEditing = () => {
    if (!order || isVoided) return;
    setEditFaultType(order.faultType);
    setEditFaultDescription(order.faultDescription);
    setEditLaborFee(order.laborFee);
    setEditItems(order.items.map((item) => ({ ...item })));
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditFaultType('');
    setEditFaultDescription('');
    setEditLaborFee(0);
    setEditItems([]);
  };

  const updateEditItem = (itemId: string, field: 'quantity' | 'unitPrice', value: number) => {
    setEditItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const newItem = { ...item, [field]: value };
        newItem.subtotal = newItem.quantity * newItem.unitPrice;
        return newItem;
      })
    );
  };

  const saveEditing = () => {
    if (!order) return;
    if (hasAnyStockInsufficient) {
      alert('部分配件库存不足，请调整后再保存');
      return;
    }
    const success = updateRepairOrder(order.id, {
      items: editItems,
      laborFee: editLaborFee,
      faultDescription: editFaultDescription,
      faultType: editFaultType,
    });
    if (!success) {
      alert('部分配件库存不足，请调整后再保存');
      return;
    }
    setIsEditing(false);
  };

  const handleMarkPaid = () => {
    if (!order) return;
    setPaymentMethod('现金');
    setPaymentNote('');
    setShowPaymentDialog(true);
  };

  const confirmPayment = () => {
    if (!order) return;
    updateRepairOrderStatus(order.id, '已完成', {
      method: paymentMethod,
      note: paymentNote.trim() || undefined,
    });
    setShowPaymentDialog(false);
    setPaymentMethod('现金');
    setPaymentNote('');
  };

  const handleVoid = () => {
    if (!order || !voidReason.trim()) return;
    if (window.confirm('确定要作废该维修单吗？此操作不可撤销。')) {
      voidRepairOrder(order.id, voidReason.trim());
      setShowVoidDialog(false);
      setVoidReason('');
    }
  };

  const handlePrint = () => {
    if (!order) return;
    window.open(`/print/${order.id}`, '_blank');
    incrementPrintCount(order.id);
  };

  const partsTotal = useMemo(() => {
    if (isEditing) {
      return editItems.reduce((sum, item) => sum + item.subtotal, 0);
    }
    return order?.items.reduce((sum, item) => sum + item.subtotal, 0) || 0;
  }, [order, isEditing, editItems]);

  const currentLaborFee = isEditing ? editLaborFee : order?.laborFee || 0;
  const totalAmount = partsTotal + currentLaborFee;

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate('/repairs')}
            className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-5 h-5" />
            返回列表
          </button>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg">未找到该维修单</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {isVoided && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <Trash2 className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-800">该维修单已作废</h3>
                {order.voidReason && (
                  <p className="mt-1 text-sm text-red-700">作废原因：{order.voidReason}</p>
                )}
                {order.voidedAt && (
                  <p className="mt-1 text-sm text-red-600">作废时间：{formatDate(order.voidedAt, true)}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/repairs')}
            className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            返回列表
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Printer className="w-4 h-4" />
              打印维修单
            </button>
            {!isVoided && !isEditing && (
              <>
                <button
                  onClick={startEditing}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  编辑维修单
                </button>
                {order.status === '待付款' && (
                  <button
                    onClick={handleMarkPaid}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    标记为已收款
                  </button>
                )}
                <button
                  onClick={() => setShowVoidDialog(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  作废
                </button>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-6">
          <div className="text-center mb-8 pb-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">维修单</h1>
            <p className="text-sm text-gray-500">单号: {order.id}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mb-8">
            <div>
              <span className="text-sm text-gray-500">车牌号:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {order.plateNumber}
              </span>
            </div>
            <div>
              <span className="text-sm text-gray-500">车主电话:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {order.ownerPhone}
              </span>
            </div>
            {order.ownerName && (
              <div>
                <span className="text-sm text-gray-500">车主姓名:</span>
                <span className="ml-2 text-base font-medium text-gray-900">
                  {order.ownerName}
                </span>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500">故障类型:</span>
              {isEditing ? (
                <select
                  value={editFaultType}
                  onChange={(e) => setEditFaultType(e.target.value)}
                  className="ml-2 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                >
                  <option value="">请选择故障类型</option>
                  {FAULT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="ml-2 text-base font-medium text-gray-900">
                  {order.faultType}
                </span>
              )}
            </div>
            <div>
              <span className="text-sm text-gray-500">维修日期:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {formatDate(order.repairDate, true)}
              </span>
            </div>
            <div>
              <span className="text-sm text-gray-500">状态:</span>
              <span className="ml-2">
                <span
                  className={cn(
                    'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                    order.status === '已完成'
                      ? 'bg-green-100 text-green-800'
                      : order.status === '已作废'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-orange-100 text-orange-800'
                  )}
                >
                  {order.status}
                </span>
              </span>
            </div>
            {order.status === '已完成' && order.paidAt && (
              <div>
                <span className="text-sm text-gray-500">收款时间:</span>
                <span className="ml-2 text-base font-medium text-gray-900">
                  {formatDate(order.paidAt, true)}
                </span>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500">创建时间:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {formatDate(order.createdAt, true)}
              </span>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-sm font-medium text-gray-500 mb-2">
              故障描述
            </h3>
            {isEditing ? (
              <textarea
                value={editFaultDescription}
                onChange={(e) => setEditFaultDescription(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="请描述故障现象"
              />
            ) : (
              <div className="p-4 bg-gray-50 rounded-lg text-gray-900">
                {order.faultDescription || '-'}
              </div>
            )}
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              配件明细
            </h3>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                      序号
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                      配件名称
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                      规格
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">
                      单位
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">
                      数量
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">
                      单价
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">
                      小计
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(isEditing ? editItems : order.items).map((item, index) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {item.partName}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {item.partSpec}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {item.partUnit || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {isEditing ? (
                          <div className="flex flex-col items-end">
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) =>
                                  updateEditItem(item.id, 'quantity', Number(e.target.value))
                                }
                                className={cn(
                                  "w-20 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-1 text-right",
                                  isStockInsufficient(item.partId)
                                    ? "border-red-500 focus:ring-red-500"
                                    : "border-gray-300 focus:ring-blue-500"
                                )}
                              />
                              <span className="text-xs text-gray-500 whitespace-nowrap">
                                （可用: {getAvailableStock(item.partId)}）
                              </span>
                            </div>
                            {isStockInsufficient(item.partId) && (
                              <span className="text-xs text-red-500 mt-1">库存不足</span>
                            )}
                          </div>
                        ) : (
                          item.quantity
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateEditItem(item.id, 'unitPrice', Number(e.target.value))
                            }
                            className="w-24 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-right"
                          />
                        ) : (
                          `¥${item.unitPrice.toFixed(2)}`
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                        ¥{item.subtotal.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 pt-4 border-t border-gray-200">
            <div className="w-full max-w-xs">
              <div className="flex justify-between py-1.5 text-sm">
                <span className="text-gray-500">配件总金额:</span>
                <span className="font-medium text-gray-900">
                  ¥{partsTotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-sm items-center">
                <span className="text-gray-500">工时费:</span>
                {isEditing ? (
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editLaborFee}
                    onChange={(e) => setEditLaborFee(Number(e.target.value))}
                    className="w-32 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-right"
                  />
                ) : (
                  <span className="font-medium text-gray-900">
                    ¥{order.laborFee.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="flex justify-between py-3 border-t border-gray-200 mt-2">
                <span className="text-base font-medium text-gray-900">
                  总金额:
                </span>
                <span className="text-xl font-bold text-gray-900">
                  ¥{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-200">
              <button
                onClick={cancelEditing}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                <X className="w-4 h-4" />
                取消编辑
              </button>
              <button
                onClick={saveEditing}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <Save className="w-4 h-4" />
                保存修改
              </button>
            </div>
          )}
        </div>

        {showVoidDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">作废维修单</h3>
                <button
                  onClick={() => {
                    setShowVoidDialog(false);
                    setVoidReason('');
                  }}
                  className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="px-6 py-4">
                <p className="text-sm text-gray-600 mb-4">
                  作废后将恢复配件库存，此操作不可撤销。请输入作废原因：
                </p>
                <textarea
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  rows={3}
                  placeholder="请输入作废原因"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 border-t px-6 py-4">
                <button
                  onClick={() => {
                    setShowVoidDialog(false);
                    setVoidReason('');
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleVoid}
                  disabled={!voidReason.trim()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-red-300 disabled:cursor-not-allowed"
                >
                  确认作废
                </button>
              </div>
            </div>
          </div>
        )}

        {showPaymentDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">确认收款</h3>
                <button
                  onClick={() => {
                    setShowPaymentDialog(false);
                    setPaymentMethod('现金');
                    setPaymentNote('');
                  }}
                  className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="px-6 py-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    收款金额
                  </label>
                  <input
                    type="text"
                    value={`¥${totalAmount.toFixed(2)}`}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    收款方式
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    收款备注
                  </label>
                  <textarea
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    rows={3}
                    placeholder="请输入备注信息（可选）"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t px-6 py-4">
                <button
                  onClick={() => {
                    setShowPaymentDialog(false);
                    setPaymentMethod('现金');
                    setPaymentNote('');
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={confirmPayment}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  确认收款
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
