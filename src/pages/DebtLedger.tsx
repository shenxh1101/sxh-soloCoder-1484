import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CreditCard, DollarSign, Search, Eye, CheckCircle, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatDate, formatMoney } from '@/utils/format';
import type { RepairOrder, PaymentMethod } from '@/types';

interface Filters {
  plateNumber: string;
  ownerName: string;
  month: string;
}

interface ConfirmDialogProps {
  order: RepairOrder | null;
  onClose: () => void;
  onConfirm: (method: PaymentMethod, note?: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['现金', '微信', '支付宝', '银行卡', '挂账'];

function ConfirmDialog({ order, onClose, onConfirm }: ConfirmDialogProps) {
  const [method, setMethod] = useState<PaymentMethod>('现金');
  const [note, setNote] = useState('');

  if (!order) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(method, note || undefined);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">确认收款</h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className="rounded-md bg-gray-50 p-4 mb-4">
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>车牌号：</span>
                <span className="font-medium text-gray-900">{order.plateNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>车主姓名：</span>
                <span className="font-medium text-gray-900">{order.ownerName || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>维修日期：</span>
                <span className="font-medium text-gray-900">{formatDate(order.repairDate)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                收款金额
              </label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 font-bold text-lg text-orange-600">
                ¥{formatMoney(order.totalAmount)}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                收款方式 <span className="text-red-500">*</span>
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-20"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                收款备注
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="请输入备注信息（选填）"
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-20 resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t pt-4 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="w-4 h-4" />
              确认收款
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DebtLedger() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const getUnpaidOrders = useStore((s) => s.getUnpaidOrders);
  const updateRepairOrderStatus = useStore((s) => s.updateRepairOrderStatus);

  const [filters, setFilters] = useState<Filters>({
    plateNumber: '',
    ownerName: '',
    month: '',
  });
  const [appliedFilters, setAppliedFilters] = useState<Filters>({
    plateNumber: '',
    ownerName: '',
    month: '',
  });
  const [confirmOrder, setConfirmOrder] = useState<RepairOrder | null>(null);
  const [searchTriggered, setSearchTriggered] = useState(false);

  useEffect(() => {
    const monthParam = searchParams.get('month');
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      setFilters((prev) => ({ ...prev, month: monthParam }));
      setAppliedFilters((prev) => ({ ...prev, month: monthParam }));
      setSearchTriggered((v) => !v);
    }
  }, [searchParams]);

  const orders = useMemo(() => {
    return getUnpaidOrders({
      plateNumber: appliedFilters.plateNumber || undefined,
      ownerName: appliedFilters.ownerName || undefined,
      month: appliedFilters.month || undefined,
    });
  }, [getUnpaidOrders, appliedFilters, searchTriggered]);

  const totalUnpaidCount = orders.length;
  const totalUnpaidAmount = orders.reduce((sum, order) => sum + order.totalAmount, 0);

  const handleSearch = () => {
    setAppliedFilters({ ...filters });
    setSearchTriggered((v) => !v);
  };

  const handleReset = () => {
    const empty = { plateNumber: '', ownerName: '', month: '' };
    setFilters(empty);
    setAppliedFilters(empty);
    setSearchTriggered((v) => !v);
  };

  const handleCollect = (order: RepairOrder) => {
    setConfirmOrder(order);
  };

  const handleConfirmCollect = (method: PaymentMethod, note?: string) => {
    if (confirmOrder) {
      updateRepairOrderStatus(confirmOrder.id, '已完成', { method, note });
      setConfirmOrder(null);
      setSearchTriggered((v) => !v);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">欠款台账</h1>
          <p className="mt-1 text-sm text-gray-500">管理待付款的维修单，查看和收取欠款</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
          <div className="rounded-lg bg-white p-5 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-orange-100 p-3 text-orange-600">
                <CreditCard size={24} />
              </div>
              <div>
                <p className="text-sm text-gray-500">待付款单数</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">{totalUnpaidCount}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-white p-5 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-orange-100 p-3 text-orange-600">
                <DollarSign size={24} />
              </div>
              <div>
                <p className="text-sm text-gray-500">待付款总金额</p>
                <p className="mt-1 text-2xl font-bold text-orange-600">¥{formatMoney(totalUnpaidAmount)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                车牌号
              </label>
              <input
                type="text"
                value={filters.plateNumber}
                onChange={(e) => setFilters({ ...filters, plateNumber: e.target.value })}
                placeholder="请输入车牌号"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                车主姓名
              </label>
              <input
                type="text"
                value={filters.ownerName}
                onChange={(e) => setFilters({ ...filters, ownerName: e.target.value })}
                placeholder="请输入车主姓名"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                月份
              </label>
              <input
                type="month"
                value={filters.month}
                onChange={(e) => setFilters({ ...filters, month: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                onClick={handleSearch}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Search className="w-4 h-4" />
                查询
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                重置
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    序号
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    车牌号
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    车主姓名
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    车主电话
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    维修日期
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    故障类型
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    总金额
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-gray-500">
                      暂无待付款记录
                    </td>
                  </tr>
                ) : (
                  orders.map((order, index) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {order.plateNumber}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {order.ownerName || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {order.ownerPhone}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(order.repairDate)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {order.faultType}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                        ¥{formatMoney(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/repairs/${order.id}`)}
                            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                          >
                            <Eye className="w-4 h-4" />
                            查看详情
                          </button>
                          <button
                            onClick={() => handleCollect(order)}
                            className="inline-flex items-center gap-1 text-green-600 hover:text-green-700 font-medium"
                          >
                            <CreditCard className="w-4 h-4" />
                            收款
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {orders.length > 0 && (
                <tfoot className="bg-gray-50 border-t border-gray-200">
                  <tr>
                    <td colSpan={6} className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">
                      待付款总额：
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-orange-600">
                      ¥{formatMoney(totalUnpaidAmount)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      <ConfirmDialog
        order={confirmOrder}
        onClose={() => setConfirmOrder(null)}
        onConfirm={handleConfirmCollect}
      />
    </div>
  );
}
