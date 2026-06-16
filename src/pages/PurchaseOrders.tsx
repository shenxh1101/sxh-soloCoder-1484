import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  ShoppingCart,
  X,
  Receipt,
  Plus,
  ChevronLeft,
  Package,
  DollarSign,
  CheckCircle,
  Clock,
  AlertTriangle,
  Edit3,
  Trash2,
  FileText,
  CreditCard,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatDate, formatMoney, generatePurchaseOrderNo } from '@/utils/format';
import type {
  PurchaseOrder,
  PurchaseOrderItem,
  SupplierStats,
  Part,
  PaymentMethod,
} from '@/types';

const statusColors: Record<string, string> = {
  待入库: 'bg-gray-100 text-gray-700',
  部分入库: 'bg-yellow-100 text-yellow-700',
  已入库: 'bg-green-100 text-green-700',
  已作废: 'bg-red-100 text-red-700',
};

const paymentStatusColors: Record<string, string> = {
  未付款: 'bg-red-100 text-red-700',
  部分付款: 'bg-yellow-100 text-yellow-700',
  已付款: 'bg-green-100 text-green-700',
};

function SupplierDetailModal({
  supplier,
  onClose,
}: {
  supplier: SupplierStats | null;
  onClose: () => void;
}) {
  if (!supplier) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl rounded-lg bg-white shadow-xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              {supplier.supplier}
            </h3>
            <p className="text-sm text-gray-500 mt-1">供应商采购详情</p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-4 overflow-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">采购总金额</p>
              <p className="text-2xl font-bold text-gray-900">
                ¥{formatMoney(supplier.totalPurchaseAmount)}
              </p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">已付款</p>
              <p className="text-2xl font-bold text-green-600">
                ¥{formatMoney(supplier.totalPaidAmount)}
              </p>
            </div>
            <div className="bg-red-50 rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">未结算</p>
              <p className="text-2xl font-bold text-red-600">
                ¥{formatMoney(supplier.totalUnpaidAmount)}
              </p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">采购次数</p>
              <p className="text-2xl font-bold text-blue-600">
                {supplier.purchaseCount} 次
              </p>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-3">按月份汇总</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-2 text-left font-medium text-gray-600">月份</th>
                    <th className="px-4 py-2 text-right font-medium text-gray-600">采购金额</th>
                    <th className="px-4 py-2 text-right font-medium text-gray-600">已付款</th>
                    <th className="px-4 py-2 text-right font-medium text-gray-600">未付款</th>
                  </tr>
                </thead>
                <tbody>
                  {supplier.monthStats.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                        暂无月度数据
                      </td>
                    </tr>
                  ) : (
                    supplier.monthStats.map((stat) => (
                      <tr key={stat.month} className="border-b">
                        <td className="px-4 py-2 text-gray-700">{stat.month}</td>
                        <td className="px-4 py-2 text-right text-gray-900">
                          ¥{formatMoney(stat.purchaseAmount)}
                        </td>
                        <td className="px-4 py-2 text-right text-green-600">
                          ¥{formatMoney(stat.paidAmount)}
                        </td>
                        <td className="px-4 py-2 text-right text-red-600">
                          ¥{formatMoney(stat.unpaidAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3">最近采购配件</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-2 text-left font-medium text-gray-600">配件名称</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-600">规格</th>
                    <th className="px-4 py-2 text-right font-medium text-gray-600">采购数量</th>
                    <th className="px-4 py-2 text-right font-medium text-gray-600">采购金额</th>
                    <th className="px-4 py-2 text-left font-medium text-gray-600">最近采购</th>
                  </tr>
                </thead>
                <tbody>
                  {supplier.recentParts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        暂无采购配件记录
                      </td>
                    </tr>
                  ) : (
                    supplier.recentParts.map((part) => (
                      <tr key={part.partId} className="border-b">
                        <td className="px-4 py-2 font-medium text-gray-900">{part.name}</td>
                        <td className="px-4 py-2 text-gray-600">{part.spec}</td>
                        <td className="px-4 py-2 text-right text-gray-700">{part.quantity}</td>
                        <td className="px-4 py-2 text-right text-gray-900">
                          ¥{formatMoney(part.amount)}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {formatDate(part.lastPurchase)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NewPurchaseModal({
  onClose,
  onSave,
  parts,
  supplierList,
}: {
  onClose: () => void;
  onSave: (order: Omit<PurchaseOrder, 'id' | 'status' | 'paymentStatus' | 'paidAmount' | 'createdAt' | 'updatedAt'>) => void;
  parts: Part[];
  supplierList: string[];
}) {
  const [supplier, setSupplier] = useState('');
  const [customSupplier, setCustomSupplier] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [items, setItems] = useState<Array<Omit<PurchaseOrderItem, 'id' | 'purchaseOrderId' | 'receivedQuantity'>>>(
    []
  );

  const addItem = () => {
    if (parts.length === 0) return;
    const firstPart = parts[0];
    setItems([
      ...items,
      {
        partId: firstPart.id,
        partName: firstPart.name,
        partSpec: firstPart.spec,
        partUnit: firstPart.unit,
        quantity: 1,
        purchasePrice: firstPart.costPrice,
        subtotal: firstPart.costPrice,
      },
    ]);
  };

  const updateItem = (
    index: number,
    field: string,
    value: string | number
  ) => {
    const newItems = [...items];
    (newItems[index] as any)[field] = value;
    if (field === 'partId') {
      const part = parts.find((p) => p.id === value);
      if (part) {
        newItems[index].partName = part.name;
        newItems[index].partSpec = part.spec;
        newItems[index].partUnit = part.unit;
        newItems[index].purchasePrice = part.costPrice;
      }
    }
    newItems[index].subtotal =
      newItems[index].quantity * newItems[index].purchasePrice;
    setItems(newItems);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);

  const handleSave = () => {
    const actualSupplier = supplier === 'custom' ? customSupplier : supplier;
    if (!actualSupplier) {
      alert('请选择或输入供应商');
      return;
    }
    if (items.length === 0) {
      alert('请添加至少一个配件');
      return;
    }
    onSave({
      supplier: actualSupplier,
      purchaseOrderNo: generatePurchaseOrderNo(),
      purchaseDate,
      totalAmount,
      note: note || undefined,
      items: items as any,
    });
    onClose();
  };

  useEffect(() => {
    if (parts.length > 0) {
      addItem();
    }
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-4xl rounded-lg bg-white shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Plus className="w-5 h-5 text-blue-600" />
            新增采购单
          </h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-4 overflow-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                供应商
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">请选择供应商</option>
                {supplierList.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                <option value="custom">+ 新增供应商</option>
              </select>
              {supplier === 'custom' && (
                <input
                  type="text"
                  placeholder="请输入供应商名称"
                  value={customSupplier}
                  onChange={(e) => setCustomSupplier(e.target.value)}
                  className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                采购日期
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              备注
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="选填"
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">
                采购配件
              </label>
              <button
                onClick={addItem}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
              >
                <Plus size={16} />
                添加配件
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg p-3"
                >
                  <div className="col-span-4">
                    <select
                      value={item.partId}
                      onChange={(e) => updateItem(index, 'partId', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    >
                      {parts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.spec})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, 'quantity', Number(e.target.value) || 0)
                      }
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="数量"
                    />
                  </div>
                  <div className="col-span-1 text-center text-gray-500 text-sm">
                    {item.partUnit}
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.purchasePrice}
                      onChange={(e) =>
                        updateItem(index, 'purchasePrice', Number(e.target.value) || 0)
                      }
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="进价"
                    />
                  </div>
                  <div className="col-span-2 text-right text-sm font-medium text-gray-900">
                    ¥{formatMoney(item.subtotal)}
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      onClick={() => removeItem(index)}
                      className="text-red-400 hover:text-red-600 p-1"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {items.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                点击上方"添加配件"按钮开始录入
              </div>
            )}
          </div>
        </div>

        <div className="border-t px-6 py-4 flex items-center justify-between">
          <div className="text-lg font-semibold text-gray-900">
            合计：<span className="text-blue-600">¥{formatMoney(totalAmount)}</span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              保存采购单
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PurchaseOrderDetail({
  order,
  onBack,
  onReceiveItem,
  onUpdateNote,
  onUpdatePayment,
  onVoid,
  parts,
}: {
  order: PurchaseOrder;
  onBack: () => void;
  onReceiveItem: (itemId: string, qty: number) => void;
  onUpdateNote: (note: string) => void;
  onUpdatePayment: (amount: number, method: PaymentMethod, note?: string) => void;
  onVoid: (reason: string) => void;
  parts: Part[];
}) {
  const [editingNote, setEditingNote] = useState(false);
  const [noteValue, setNoteValue] = useState(order.note || '');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('银行转账' as any);
  const [paymentNote, setPaymentNote] = useState('');
  const [showVoidModal, setShowVoidModal] = useState(false);
  const [voidReason, setVoidReason] = useState('');

  const remainingAmount = order.totalAmount - order.paidAmount;

  const handleSaveNote = () => {
    onUpdateNote(noteValue);
    setEditingNote(false);
  };

  const handlePayment = () => {
    const amount = Number(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('请输入有效金额');
      return;
    }
    if (amount > remainingAmount) {
      alert('付款金额不能超过未付款金额');
      return;
    }
    onUpdatePayment(amount, paymentMethod, paymentNote || undefined);
    setShowPaymentModal(false);
    setPaymentAmount('');
    setPaymentNote('');
  };

  const handleVoid = () => {
    if (!voidReason.trim()) {
      alert('请输入作废原因');
      return;
    }
    onVoid(voidReason);
    setShowVoidModal(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ChevronLeft size={20} />
            返回采购单列表
          </button>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Receipt className="w-6 h-6 text-blue-600" />
                采购单详情
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                进货单号：{order.purchaseOrderNo}
              </p>
            </div>
            <div className="flex gap-2">
              {order.status !== '已作废' && (
                <>
                  <button
                    onClick={() => setShowPaymentModal(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center gap-2"
                  >
                    <DollarSign size={16} />
                    登记付款
                  </button>
                  <button
                    onClick={() => setShowVoidModal(true)}
                    className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 font-medium flex items-center gap-2"
                  >
                    <Trash2 size={16} />
                    作废
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">供应商</p>
                  <p className="font-semibold text-gray-900">{order.supplier}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">采购日期</p>
                  <p className="font-medium text-gray-700">{formatDate(order.purchaseDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">入库状态</p>
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}
                  >
                    {order.status}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-500">付款状态</p>
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${paymentStatusColors[order.paymentStatus]}`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  采购明细
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-3 text-left font-medium text-gray-600">
                          配件名称
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-gray-600">
                          规格
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">
                          采购数量
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">
                          已入库
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">
                          进货单价
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-gray-600">
                          金额
                        </th>
                        <th className="px-4 py-3 text-center font-medium text-gray-600">
                          操作
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => {
                        const remainingQty = item.quantity - item.receivedQuantity;
                        const canReceive = remainingQty > 0 && order.status !== '已作废';
                        return (
                          <tr key={item.id} className="border-b">
                            <td className="px-4 py-3 font-medium text-gray-900">
                              {item.partName}
                            </td>
                            <td className="px-4 py-3 text-gray-600">{item.partSpec}</td>
                            <td className="px-4 py-3 text-right text-gray-700">
                              {item.quantity} {item.partUnit}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span
                                className={`font-medium ${
                                  item.receivedQuantity >= item.quantity
                                    ? 'text-green-600'
                                    : 'text-gray-700'
                                }`}
                              >
                                {item.receivedQuantity} {item.partUnit}
                              </span>
                              {item.receivedQuantity < item.quantity && (
                                <span className="text-xs text-gray-400 ml-1">
                                  (剩 {remainingQty})
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-gray-700">
                              ¥{formatMoney(item.purchasePrice)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-gray-900">
                              ¥{formatMoney(item.subtotal)}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {canReceive && (
                                <button
                                  onClick={() => {
                                    const qty = prompt(
                                      `请输入入库数量（剩余 ${remainingQty} ${item.partUnit}）：`,
                                      String(remainingQty)
                                    );
                                    if (qty !== null) {
                                      const num = Number(qty);
                                      if (!isNaN(num) && num > 0 && num <= remainingQty) {
                                        onReceiveItem(item.id, num);
                                      }
                                    }
                                  }}
                                  className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                                >
                                  入库
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-50 font-semibold">
                        <td colSpan={5} className="px-4 py-3 text-right">
                          合计：
                        </td>
                        <td className="px-4 py-3 text-right text-blue-600 text-lg">
                          ¥{formatMoney(order.totalAmount)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  备注
                </h3>
                {!editingNote && order.status !== '已作废' && (
                  <button
                    onClick={() => setEditingNote(true)}
                    className="text-blue-600 hover:text-blue-700 text-sm"
                  >
                    <Edit3 size={14} className="inline mr-1" />
                    编辑
                  </button>
                )}
              </div>
              {editingNote ? (
                <div className="space-y-3">
                  <textarea
                    value={noteValue}
                    onChange={(e) => setNoteValue(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="添加备注..."
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => {
                        setNoteValue(order.note || '');
                        setEditingNote(false);
                      }}
                      className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-50"
                    >
                      取消
                    </button>
                    <button
                      onClick={handleSaveNote}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                    >
                      保存
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-gray-600">{order.note || '暂无备注'}</p>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                付款信息
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">总金额</span>
                  <span className="font-semibold text-gray-900">
                    ¥{formatMoney(order.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">已付款</span>
                  <span className="font-semibold text-green-600">
                    ¥{formatMoney(order.paidAmount)}
                  </span>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">待付款</span>
                    <span className="font-bold text-red-600 text-lg">
                      ¥{formatMoney(remainingAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                入库进度
              </h3>
              {(() => {
                const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);
                const receivedQty = order.items.reduce((s, i) => s + i.receivedQuantity, 0);
                const progress = totalQty > 0 ? (receivedQty / totalQty) * 100 : 0;
                return (
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-500">
                        {receivedQty} / {totalQty} 件
                      </span>
                      <span className="font-medium text-gray-700">{progress.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          progress >= 100 ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-lg font-semibold text-gray-900">登记付款</h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  应付金额
                </label>
                <p className="text-2xl font-bold text-red-600">
                  ¥{formatMoney(remainingAmount)}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  本次付款金额
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder={String(remainingAmount)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  付款方式
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="现金">现金</option>
                  <option value="微信">微信</option>
                  <option value="支付宝">支付宝</option>
                  <option value="银行卡">银行卡</option>
                  <option value="挂账">挂账</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  备注
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="选填"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="border-t px-6 py-4 flex gap-3 justify-end">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handlePayment}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
              >
                确认付款
              </button>
            </div>
          </div>
        </div>
      )}

      {showVoidModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 text-red-600">
                <AlertTriangle size={20} />
                作废采购单
              </h3>
              <button
                onClick={() => setShowVoidModal(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-6 py-4">
              <p className="text-gray-600 mb-4">
                作废后，已入库的配件将自动退回库存，此操作不可撤销。
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  作废原因
                </label>
                <textarea
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  rows={3}
                  placeholder="请输入作废原因"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
            </div>
            <div className="border-t px-6 py-4 flex gap-3 justify-end">
              <button
                onClick={() => setShowVoidModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleVoid}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
              >
                确认作废
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PurchaseOrders() {
  const navigate = useNavigate();
  const params = useParams();
  const {
    purchaseOrders,
    parts,
    getSupplierStats,
    getSupplierList,
    getSupplierDetail,
    addPurchaseOrder,
    updatePurchaseOrder,
    receivePurchaseOrderItem,
    updatePurchasePayment,
    voidPurchaseOrder,
    getPurchaseOrderById,
  } = useStore();

  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [selectedSupplierDetail, setSelectedSupplierDetail] = useState<SupplierStats | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const supplierList = useMemo(() => getSupplierList(), [getSupplierList]);
  const allSupplierStats = useMemo(() => getSupplierStats(), [getSupplierStats]);

  const currentOrder = params.id ? getPurchaseOrderById(params.id) : null;

  const filteredStats = useMemo(() => {
    if (selectedSupplier === 'all') return allSupplierStats;
    return allSupplierStats.filter((s) => s.supplier === selectedSupplier);
  }, [allSupplierStats, selectedSupplier]);

  const filteredOrders = useMemo(() => {
    let orders = [...purchaseOrders];
    if (selectedSupplier !== 'all') {
      orders = orders.filter((o) => o.supplier === selectedSupplier);
    }
    if (statusFilter !== 'all') {
      orders = orders.filter((o) => o.status === statusFilter);
    }
    return orders.sort(
      (a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime()
    );
  }, [purchaseOrders, selectedSupplier, statusFilter]);

  if (currentOrder && params.id) {
    return (
      <PurchaseOrderDetail
        order={currentOrder}
        onBack={() => navigate('/purchase-orders')}
        onReceiveItem={(itemId, qty) => receivePurchaseOrderItem(params.id!, itemId, qty)}
        onUpdateNote={(note) => updatePurchaseOrder(params.id!, { note })}
        onUpdatePayment={(amount, method, note) =>
          updatePurchasePayment(params.id!, amount, method, note)
        }
        onVoid={(reason) => {
          voidPurchaseOrder(params.id!, reason);
          navigate('/purchase-orders');
        }}
        parts={parts}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">采购管理</h1>
            <p className="mt-1 text-sm text-gray-500">
              管理采购单、供应商和入库记录
            </p>
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2"
          >
            <Plus size={18} />
            新增采购单
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                供应商
              </label>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="all">全部供应商</option>
                {supplierList.map((supplier) => (
                  <option key={supplier} value={supplier}>
                    {supplier}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                入库状态
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="all">全部状态</option>
                <option value="待入库">待入库</option>
                <option value="部分入库">部分入库</option>
                <option value="已入库">已入库</option>
                <option value="已作废">已作废</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">供应商采购统计</h2>
          {filteredStats.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center text-gray-500">
              暂无供应商采购数据
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStats.map((stat) => (
                <div
                  key={stat.supplier}
                  onClick={() => setSelectedSupplierDetail(stat)}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-full bg-blue-100 p-2.5 group-hover:bg-blue-200 transition-colors">
                        <Building2 className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{stat.supplier}</h3>
                      </div>
                    </div>
                    <ShoppingCart className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">采购次数</span>
                      <span className="text-lg font-bold text-gray-900">
                        {stat.purchaseCount} 次
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">采购总金额</span>
                      <span className="text-lg font-bold text-blue-600">
                        ¥{formatMoney(stat.totalPurchaseAmount)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                      <div>
                        <span className="text-xs text-gray-500">已付款</span>
                        <p className="text-sm font-semibold text-green-600">
                          ¥{formatMoney(stat.totalPaidAmount)}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-gray-500">未结算</span>
                        <p className="text-sm font-semibold text-red-600">
                          ¥{formatMoney(stat.totalUnpaidAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-400 text-center group-hover:text-blue-500 transition-colors">
                      点击查看采购详情
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-gray-500" />
              采购单列表
            </h2>
            <span className="text-sm text-gray-500">共 {filteredOrders.length} 条</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    采购日期
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    进货单号
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    供应商
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    总金额
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    入库状态
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    付款状态
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                      暂无采购单
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(order.purchaseDate)}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-900">
                        {order.purchaseOrderNo}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {order.supplier}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-right text-gray-900">
                        ¥{formatMoney(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}
                        >
                          {order.status === '待入库' && <Clock size={12} className="inline mr-1" />}
                          {order.status === '已入库' && <CheckCircle size={12} className="inline mr-1" />}
                          {order.status === '已作废' && <AlertTriangle size={12} className="inline mr-1" />}
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${paymentStatusColors[order.paymentStatus]}`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => navigate(`/purchase-orders/${order.id}`)}
                          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                        >
                          查看详情
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <SupplierDetailModal
        supplier={selectedSupplierDetail}
        onClose={() => setSelectedSupplierDetail(null)}
      />

      {showNewModal && (
        <NewPurchaseModal
          onClose={() => setShowNewModal(false)}
          onSave={(order) => addPurchaseOrder(order)}
          parts={parts}
          supplierList={supplierList}
        />
      )}
    </div>
  );
}
