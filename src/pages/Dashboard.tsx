import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  DollarSign,
  AlertTriangle,
  Package as PackageIcon,
  Plus,
  ArrowDownToLine,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '@/store/useStore';

const formatCurrency = (amount: number): string => {
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isToday = (dateStr: string): boolean => {
  const date = new Date(dateStr);
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  gradient: string;
  subtitle?: string;
}

function StatCard({ title, value, icon, gradient, subtitle }: StatCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl p-6 text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${gradient}`}
    >
      <div className="absolute right-4 top-4 opacity-20">{icon}</div>
      <div className="relative z-10">
        <p className="text-sm font-medium text-white/80">{title}</p>
        <p className="mt-2 text-3xl font-bold">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-white/70">{subtitle}</p>}
      </div>
      <div className="absolute -bottom-4 -right-4 w-24 h-24 rounded-full bg-white/10" />
    </div>
  );
}

interface QuickActionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  onClick: () => void;
}

function QuickAction({ title, description, icon, gradient, onClick }: QuickActionProps) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-xl p-6 text-left text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${gradient}`}
    >
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center group-hover:bg-white/30 transition-colors duration-200">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-white/80">{description}</p>
        </div>
      </div>
      <div className="absolute -bottom-6 -right-6 w-28 h-28 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors duration-200" />
    </button>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { repairOrders, getLowStockParts, getMonthlyStats, stockIn } = useStore();
  const [stockInQuantities, setStockInQuantities] = useState<Record<string, number>>({});

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const lowStockParts = useMemo(() => getLowStockParts(), [getLowStockParts]);
  const monthlyStats = useMemo(
    () => getMonthlyStats(currentYear, currentMonth),
    [getMonthlyStats, currentYear, currentMonth]
  );

  const todayRepairs = useMemo(
    () => repairOrders.filter((order) => isToday(order.repairDate)).length,
    [repairOrders]
  );

  const recentRepairs = useMemo(
    () =>
      [...repairOrders]
        .sort((a, b) => new Date(b.repairDate).getTime() - new Date(a.repairDate).getTime())
        .slice(0, 5),
    [repairOrders]
  );

  const topPartUsage = monthlyStats.partUsageStats.slice(0, 1);
  const topPartName = topPartUsage[0]?.name || '-';
  const topPartQuantity = topPartUsage[0]?.quantity || 0;

  const handleStockInChange = (partId: string, value: string) => {
    const num = parseInt(value) || 0;
    setStockInQuantities((prev) => ({ ...prev, [partId]: Math.max(0, num) }));
  };

  const handleQuickStockIn = (partId: string) => {
    const quantity = stockInQuantities[partId] || 10;
    stockIn(partId, quantity, '快速入库');
    setStockInQuantities((prev) => ({ ...prev, [partId]: 0 }));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="今日维修数"
          value={todayRepairs}
          icon={<Wrench size={48} />}
          gradient="bg-gradient-to-br from-blue-500 to-blue-700"
          subtitle="单"
        />
        <StatCard
          title="本月营收"
          value={formatCurrency(monthlyStats.totalRevenue)}
          icon={<DollarSign size={48} />}
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-700"
          subtitle={`${currentYear}年${currentMonth}月`}
        />
        <StatCard
          title="库存预警"
          value={lowStockParts.length}
          icon={<AlertTriangle size={48} />}
          gradient="bg-gradient-to-br from-orange-500 to-red-600"
          subtitle="个配件库存不足"
        />
        <StatCard
          title="常用配件消耗"
          value={topPartQuantity}
          icon={<PackageIcon size={48} />}
          gradient="bg-gradient-to-br from-purple-500 to-purple-700"
          subtitle={topPartName !== '-' ? `${topPartName}（本月）` : '暂无数据'}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <QuickAction
          title="新增维修记录"
          description="快速创建新的维修工单"
          icon={<Plus size={24} />}
          gradient="bg-gradient-to-br from-blue-600 to-indigo-700"
          onClick={() => navigate('/repairs')}
        />
        <QuickAction
          title="配件入库"
          description="登记新到配件入库"
          icon={<ArrowDownToLine size={24} />}
          gradient="bg-gradient-to-br from-emerald-600 to-teal-700"
          onClick={() => navigate('/inventory')}
        />
        <QuickAction
          title="查看报表"
          description="查看详细统计数据"
          icon={<BarChart3 size={24} />}
          gradient="bg-gradient-to-br from-violet-600 to-purple-700"
          onClick={() => navigate('/reports')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={20} className="text-danger" />
              <h3 className="card-title">库存预警</h3>
            </div>
            <span className="text-sm text-gray-500">{lowStockParts.length} 个配件库存不足</span>
          </div>
          <div className="card-body">
            {lowStockParts.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <TrendingUp size={48} className="mx-auto mb-3 text-success/50" />
                <p>所有配件库存充足</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockParts.map((part) => (
                  <div
                    key={part.id}
                    className="flex items-center justify-between p-4 rounded-lg border-2 border-danger/40 bg-danger/5 hover:border-danger/60 hover:bg-danger/10 transition-all duration-200"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-800">{part.name}</span>
                        <span className="text-xs text-gray-500">({part.spec})</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-sm">
                        <span className="text-danger font-medium">
                          当前库存：{part.stock} {part.unit}
                        </span>
                        <span className="text-gray-400">/</span>
                        <span className="text-gray-500">最低库存：{part.minStock} {part.unit}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <input
                        type="number"
                        min={1}
                        placeholder="数量"
                        value={stockInQuantities[part.id] || ''}
                        onChange={(e) => handleStockInChange(part.id, e.target.value)}
                        className="w-20 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:border-primary focus:ring-1 focus:ring-primary/30"
                      />
                      <button
                        onClick={() => handleQuickStockIn(part.id)}
                        className="btn btn-success btn-sm"
                      >
                        <ArrowDownToLine size={16} className="mr-1" />
                        入库
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench size={20} className="text-primary" />
              <h3 className="card-title">最近维修记录</h3>
            </div>
            <button
              onClick={() => navigate('/repairs')}
              className="text-sm text-primary hover:text-primary/80 font-medium"
            >
              查看全部 →
            </button>
          </div>
          <div className="card-body p-0">
            {recentRepairs.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Wrench size={48} className="mx-auto mb-3 text-gray-300" />
                <p>暂无维修记录</p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>车牌</th>
                    <th>日期</th>
                    <th>故障</th>
                    <th>金额</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRepairs.map((order) => (
                    <tr key={order.id}>
                      <td className="font-medium text-gray-800">{order.plateNumber}</td>
                      <td className="text-gray-600">{formatDate(order.repairDate)}</td>
                      <td className="text-gray-600 max-w-xs truncate" title={order.faultDescription}>
                        {order.faultType}
                      </td>
                      <td className="font-medium text-gray-800">{formatCurrency(order.totalAmount)}</td>
                      <td>
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            order.status === '已完成'
                              ? 'bg-success/15 text-success'
                              : 'bg-warning/15 text-warning'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
