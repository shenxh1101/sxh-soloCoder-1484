import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import RepairReceipt from '@/components/RepairReceipt';

export default function RepairDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { repairOrders, updateRepairOrderStatus } = useStore();

  const order = useMemo(() => {
    return repairOrders.find((o) => o.id === id);
  }, [repairOrders, id]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN');
  };

  const handleMarkPaid = () => {
    if (!order) return;
    if (window.confirm('确定要标记为已收款吗？')) {
      updateRepairOrderStatus(order.id, '已完成');
    }
  };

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

  const partsTotal = order.items.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/repairs')}
            className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            返回列表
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
              <span className="ml-2 text-base font-medium text-gray-900">
                {order.faultType}
              </span>
            </div>
            <div>
              <span className="text-sm text-gray-500">维修日期:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {formatDate(order.repairDate)}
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
                  {formatDate(order.paidAt)}
                </span>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500">创建时间:</span>
              <span className="ml-2 text-base font-medium text-gray-900">
                {formatDate(order.createdAt)}
              </span>
            </div>
          </div>

          {order.faultDescription && (
            <div className="mb-8">
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                故障描述
              </h3>
              <div className="p-4 bg-gray-50 rounded-lg text-gray-900">
                {order.faultDescription}
              </div>
            </div>
          )}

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
                  {order.items.map((item, index) => (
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
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 text-right">
                        ¥{item.unitPrice.toFixed(2)}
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
              <div className="flex justify-between py-1.5 text-sm">
                <span className="text-gray-500">工时费:</span>
                <span className="font-medium text-gray-900">
                  ¥{order.laborFee.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-3 border-t border-gray-200 mt-2">
                <span className="text-base font-medium text-gray-900">
                  总金额:
                </span>
                <span className="text-xl font-bold text-gray-900">
                  ¥{order.totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            修车单据
          </h3>
          <RepairReceipt repairOrder={order} />
        </div>
      </div>
    </div>
  );
}
