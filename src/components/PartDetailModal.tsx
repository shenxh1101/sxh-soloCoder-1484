import { useMemo } from 'react';
import { X, Package, TrendingDown, TrendingUp } from 'lucide-react';
import { Part, StockLog, PartPurchaseRecord } from '@/types';
import { useStore } from '@/store/useStore';
import { formatDate, formatMoney } from '@/utils/format';

interface PartDetailModalProps {
  open: boolean;
  onClose: () => void;
  part: Part | null;
}

export default function PartDetailModal({ open, onClose, part }: PartDetailModalProps) {
  const getPartPurchaseRecords = useStore((s) => s.getPartPurchaseRecords);
  const stockLogs = useStore((s) => s.stockLogs);

  const purchaseRecords = useMemo(() => {
    if (!part) return [];
    return getPartPurchaseRecords(part.id).slice(0, 10);
  }, [part, getPartPurchaseRecords]);

  const partStockLogs = useMemo(() => {
    if (!part) return [];
    return stockLogs
      .filter((log) => log.partId === part.id)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 20);
  }, [part, stockLogs]);

  if (!open || !part) return null;

  const isLowStock = part.stock < part.minStock;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-lg bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{part.name}</h3>
            <p className="mt-0.5 text-sm text-gray-500">{part.spec}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Package size={16} className="text-primary" />
              基本信息
            </h4>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-md bg-gray-50 p-3">
                <div className="text-xs text-gray-500">分类</div>
                <div className="mt-1 text-sm font-medium text-gray-900">{part.category}</div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="text-xs text-gray-500">当前库存</div>
                <div className={`mt-1 text-sm font-medium ${isLowStock ? 'text-danger' : 'text-primary'}`}>
                  {part.stock} {part.unit}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="text-xs text-gray-500">最低库存</div>
                <div className="mt-1 text-sm font-medium text-gray-900">
                  {part.minStock} {part.unit}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="text-xs text-gray-500">销售单价</div>
                <div className="mt-1 text-sm font-medium text-gray-900">
                  ¥{formatMoney(part.salePrice)}
                </div>
              </div>
              <div className="rounded-md bg-gray-50 p-3">
                <div className="text-xs text-gray-500">成本价</div>
                <div className="mt-1 text-sm font-medium text-gray-900">
                  ¥{formatMoney(part.costPrice)}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
              <TrendingDown size={16} className="text-success" />
              最近采购记录
            </h4>
            {purchaseRecords.length === 0 ? (
              <div className="rounded-md border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500">
                暂无采购记录
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        采购日期
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        数量
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        进货单价
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        供应商
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        进货单号
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {purchaseRecords.map((record: PartPurchaseRecord) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(record.createdAt)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-900">
                          {record.quantity} {part.unit}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-900">
                          ¥{formatMoney(record.purchasePrice)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500">
                          {record.supplier || '-'}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500">
                          {record.purchaseOrderNo || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
              <TrendingUp size={16} className="text-primary" />
              库存变动记录
            </h4>
            {partStockLogs.length === 0 ? (
              <div className="rounded-md border border-dashed border-gray-300 py-8 text-center text-sm text-gray-500">
                暂无库存变动记录
              </div>
            ) : (
              <div className="overflow-x-auto rounded-md border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        时间
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        类型
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        数量
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        原因
                      </th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        关联单据
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {partStockLogs.map((log: StockLog) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-900">
                          {formatDate(log.createdAt, true)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              log.type === '入库'
                                ? 'bg-success/10 text-success'
                                : 'bg-danger/10 text-danger'
                            }`}
                          >
                            {log.type}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-900">
                          {log.quantity} {part.unit}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500">
                          {log.reason}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-500">
                          {log.type === '出库' && log.relatedPlateNumber
                            ? log.relatedPlateNumber
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
