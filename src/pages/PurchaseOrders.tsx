import { useState, useMemo } from 'react';
import { Building2, ShoppingCart, X, Receipt } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatDate, formatMoney } from '@/utils/format';
import type { StockLog, SupplierStats } from '@/types';

interface SupplierDetailModalProps {
  supplier: SupplierStats | null;
  stockLogs: StockLog[];
  onClose: () => void;
}

function SupplierDetailModal({ supplier, stockLogs, onClose }: SupplierDetailModalProps) {
  const purchaseRecords = useMemo(() => {
    if (!supplier) return [];
    return stockLogs
      .filter(
        (log) =>
          log.type === '入库' &&
          log.supplier === supplier.supplier &&
          (log.reason === '采购入库' || log.purchasePrice !== undefined)
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [supplier, stockLogs]);

  const totalAmount = useMemo(() => {
    return purchaseRecords.reduce((sum, log) => {
      return sum + (log.purchasePrice || 0) * log.quantity;
    }, 0);
  }, [purchaseRecords]);

  if (!supplier) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-4xl rounded-lg bg-white shadow-xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              <span className="inline-flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                {supplier.supplier}
              </span>
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              采购记录详情
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-6 py-4 overflow-auto flex-1">
          {purchaseRecords.length === 0 ? (
            <div className="flex h-40 items-center justify-center text-gray-400">
              暂无采购记录
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="px-4 py-3 font-medium text-gray-500">采购日期</th>
                    <th className="px-4 py-3 font-medium text-gray-500">配件名称</th>
                    <th className="px-4 py-3 font-medium text-gray-500">规格</th>
                    <th className="px-4 py-3 font-medium text-gray-500 text-right">数量</th>
                    <th className="px-4 py-3 font-medium text-gray-500 text-right">进货单价</th>
                    <th className="px-4 py-3 font-medium text-gray-500 text-right">金额</th>
                    <th className="px-4 py-3 font-medium text-gray-500">进货单号</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseRecords.map((log) => {
                    const amount = (log.purchasePrice || 0) * log.quantity;
                    return (
                      <tr key={log.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-700">
                          {formatDate(log.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {log.partName}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {log.partSpec}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {log.quantity}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          ¥{formatMoney(log.purchasePrice || 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900">
                          ¥{formatMoney(amount)}
                        </td>
                        <td className="px-4 py-3 text-gray-600 font-mono text-xs">
                          {log.purchaseOrderNo || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={5} className="px-4 py-3 text-gray-900 text-right">
                      采购总金额：
                    </td>
                    <td className="px-4 py-3 text-right text-blue-600 text-lg">
                      ¥{formatMoney(totalAmount)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PurchaseOrders() {
  const { stockLogs, getSupplierStats, getSupplierList } = useStore();

  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [selectedSupplierDetail, setSelectedSupplierDetail] = useState<SupplierStats | null>(null);

  const supplierList = useMemo(() => getSupplierList(), [getSupplierList]);
  const allSupplierStats = useMemo(() => getSupplierStats(), [getSupplierStats]);

  const filteredStats = useMemo(() => {
    if (selectedSupplier === 'all') return allSupplierStats;
    return allSupplierStats.filter((s) => s.supplier === selectedSupplier);
  }, [allSupplierStats, selectedSupplier]);

  const purchaseLogs = useMemo(() => {
    let logs = stockLogs.filter(
      (log) => log.type === '入库' && log.reason === '采购入库'
    );
    if (selectedSupplier !== 'all') {
      logs = logs.filter((log) => log.supplier === selectedSupplier);
    }
    return logs.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [stockLogs, selectedSupplier]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">采购管理</h1>
          <p className="mt-1 text-sm text-gray-500">查看供应商采购统计和采购流水记录</p>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value="all">全部供应商</option>
                {supplierList.map((supplier) => (
                  <option key={supplier} value={supplier}>
                    {supplier}
                  </option>
                ))}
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
                      <span className="text-lg font-bold text-gray-900">{stat.purchaseCount} 次</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">采购总金额</span>
                      <span className="text-lg font-bold text-blue-600">¥{formatMoney(stat.totalPurchaseAmount)}</span>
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
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-gray-500" />
              采购流水
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    采购日期
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    供应商
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    配件名称
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    规格
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    数量
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    进货单价
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    金额
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    进货单号
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {purchaseLogs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                      暂无采购流水记录
                    </td>
                  </tr>
                ) : (
                  purchaseLogs.map((log) => {
                    const amount = (log.purchasePrice || 0) * log.quantity;
                    return (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {formatDate(log.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {log.supplier || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {log.partName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {log.partSpec}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {log.quantity}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          ¥{formatMoney(log.purchasePrice || 0)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                          ¥{formatMoney(amount)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 font-mono text-xs">
                          {log.purchaseOrderNo || '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <SupplierDetailModal
        supplier={selectedSupplierDetail}
        stockLogs={stockLogs}
        onClose={() => setSelectedSupplierDetail(null)}
      />
    </div>
  );
}
