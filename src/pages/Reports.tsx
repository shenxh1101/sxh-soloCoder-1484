import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { TrendingUp, DollarSign, Package, Wrench, X, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { formatDate, formatMoney } from '@/utils/format';
import type { PartUsageDetail } from '@/types';

type TabKey = 'fault' | 'parts' | 'revenue';

interface SelectedPart {
  partId: string;
  name: string;
  spec: string;
}

export default function Reports() {
  const navigate = useNavigate();
  const getMonthlyStats = useStore((s) => s.getMonthlyStats);
  const getPartUsageDetails = useStore((s) => s.getPartUsageDetails);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [activeTab, setActiveTab] = useState<TabKey>('fault');
  const [selectedPart, setSelectedPart] = useState<SelectedPart | null>(null);

  const stats = useMemo(() => getMonthlyStats(year, month), [year, month, getMonthlyStats]);

  const partUsageDetails = useMemo<PartUsageDetail[]>(() => {
    if (!selectedPart) return [];
    return getPartUsageDetails(selectedPart.partId, year, month);
  }, [selectedPart, year, month, getPartUsageDetails]);

  const partUsageSummary = useMemo(() => {
    const totalQuantity = partUsageDetails.reduce((sum, d) => sum + d.quantity, 0);
    const totalAmount = partUsageDetails.reduce((sum, d) => sum + d.amount, 0);
    return { totalQuantity, totalAmount };
  }, [partUsageDetails]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => current - i);
  }, []);

  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const faultChartData = useMemo(
    () => stats.faultTypeStats.map((item) => ({ name: item.type, 次数: item.count })),
    [stats.faultTypeStats]
  );

  const revenueChartData = useMemo(
    () =>
      stats.dailyRevenue.map((item) => ({
        日期: item.date.slice(5),
        营收: item.revenue,
      })),
    [stats.dailyRevenue]
  );

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'fault', label: '故障统计', icon: <Wrench size={18} /> },
    { key: 'parts', label: '配件使用', icon: <Package size={18} /> },
    { key: 'revenue', label: '营收统计', icon: <TrendingUp size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">统计报表</h1>
            <p className="mt-1 text-sm text-gray-500">查看维修业务的各类统计数据</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {m}月
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-6 flex gap-1 rounded-lg bg-white p-1 shadow-sm">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
                activeTab === tab.key
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'fault' && (
          <div className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {year}年{month}月 故障类型统计
            </h2>
            {faultChartData.length === 0 ? (
              <div className="flex h-80 items-center justify-center text-gray-400">
                暂无数据
              </div>
            ) : (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={faultChartData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      angle={-20}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Bar dataKey="次数" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {activeTab === 'parts' && (
          <>
            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                {year}年{month}月 配件使用排行
              </h2>
              {stats.partUsageStats.length === 0 ? (
                <div className="flex h-80 items-center justify-center text-gray-400">
                  暂无数据
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50">
                        <th className="px-4 py-3 font-medium text-gray-500">排名</th>
                        <th className="px-4 py-3 font-medium text-gray-500">配件名称（规格）</th>
                        <th className="px-4 py-3 font-medium text-gray-500 text-right">使用数量</th>
                        <th className="px-4 py-3 font-medium text-gray-500 text-right">消耗金额</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.partUsageStats.map((item, index) => (
                        <tr
                          key={item.partId}
                          onClick={() =>
                            setSelectedPart({
                              partId: item.partId,
                              name: item.name,
                              spec: item.spec,
                            })
                          }
                          className="border-b last:border-0 cursor-pointer hover:bg-blue-50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <span
                              className={cn(
                                'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                                index === 0 && 'bg-yellow-100 text-yellow-700',
                                index === 1 && 'bg-gray-200 text-gray-700',
                                index === 2 && 'bg-orange-100 text-orange-700',
                                index > 2 && 'bg-gray-100 text-gray-500'
                              )}
                            >
                              {index + 1}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {item.name} {item.spec}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-700">{item.quantity}</td>
                          <td className="px-4 py-3 text-right font-medium text-primary">
                            ¥{item.amount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {selectedPart && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl max-h-[80vh] flex flex-col">
                  <div className="flex items-center justify-between border-b px-6 py-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {selectedPart.name} {selectedPart.spec}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {year}年{month}月 使用明细
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedPart(null)}
                      className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="px-6 py-4 overflow-auto flex-1">
                    {partUsageDetails.length === 0 ? (
                      <div className="flex h-40 items-center justify-center text-gray-400">
                        暂无使用记录
                      </div>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="px-4 py-3 font-medium text-gray-500">车牌</th>
                            <th className="px-4 py-3 font-medium text-gray-500">维修日期</th>
                            <th className="px-4 py-3 font-medium text-gray-500 text-right">数量</th>
                            <th className="px-4 py-3 font-medium text-gray-500 text-right">金额</th>
                          </tr>
                        </thead>
                        <tbody>
                          {partUsageDetails.map((detail) => (
                            <tr
                              key={detail.repairOrderId}
                              onClick={() => navigate(`/repairs/${detail.repairOrderId}`)}
                              className="border-b last:border-0 cursor-pointer hover:bg-blue-50 transition-colors"
                            >
                              <td className="px-4 py-3 font-medium text-primary">
                                {detail.plateNumber}
                              </td>
                              <td className="px-4 py-3 text-gray-700">
                                {formatDate(detail.repairDate)}
                              </td>
                              <td className="px-4 py-3 text-right text-gray-700">
                                {detail.quantity}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-gray-900">
                                ¥{formatMoney(detail.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-gray-50 font-semibold">
                            <td className="px-4 py-3 text-gray-900" colSpan={2}>
                              本月合计
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              {partUsageSummary.totalQuantity}
                            </td>
                            <td className="px-4 py-3 text-right text-primary">
                              ¥{formatMoney(partUsageSummary.totalAmount)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'revenue' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-6 shadow-sm border-l-4 border-blue-500">
                <p className="text-sm text-gray-500">应收总额</p>
                <p className="mt-2 text-3xl font-bold text-blue-600">
                  ¥{stats.totalRevenue.toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-6 shadow-sm border-l-4 border-green-500">
                <p className="text-sm text-gray-500">实收总额</p>
                <p className="mt-2 text-3xl font-bold text-green-600">
                  ¥{stats.paidRevenue.toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-6 shadow-sm border-l-4 border-orange-500">
                <p className="text-sm text-gray-500">欠款总额</p>
                <p className="mt-2 text-3xl font-bold text-orange-600">
                  ¥{stats.unpaidRevenue.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-primary/10 p-3 text-primary">
                    <DollarSign size={24} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">总营收</p>
                    <p className="mt-1 text-2xl font-bold text-gray-900">
                      ¥{stats.totalRevenue.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-warning/10 p-3 text-warning">
                    <Package size={24} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">配件成本</p>
                    <p className="mt-1 text-2xl font-bold text-gray-900">
                      ¥{stats.totalPartCost.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-lg bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-success/10 p-3 text-success">
                    <TrendingUp size={24} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">毛利润</p>
                    <p className="mt-1 text-2xl font-bold text-success">
                      ¥{stats.grossProfit.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set('year', String(year));
                  params.set('month', String(month));
                  navigate(`/payment-records?${params.toString()}`);
                }}
                className="rounded-lg bg-white p-5 shadow-sm cursor-pointer hover:shadow-md transition-shadow relative"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-green-100 p-3 text-green-600">
                    <CheckCircle size={24} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">已收款金额</p>
                    <p className="mt-1 text-2xl font-bold text-green-600">
                      ¥{stats.paidRevenue.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="absolute bottom-3 right-3 text-gray-400">
                  <ArrowRight size={18} />
                </div>
              </div>
              <div
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set('month', `${year}-${String(month).padStart(2, '0')}`);
                  navigate(`/debt-ledger?${params.toString()}`);
                }}
                className="rounded-lg bg-white p-5 shadow-sm cursor-pointer hover:shadow-md transition-shadow relative"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-orange-100 p-3 text-orange-600">
                    <Clock size={24} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">待收款金额</p>
                    <p className="mt-1 text-2xl font-bold text-orange-600">
                      ¥{stats.unpaidRevenue.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="absolute bottom-3 right-3 text-gray-400">
                  <ArrowRight size={18} />
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                {year}年{month}月 收款方式统计
              </h2>
              {stats.paymentMethodStats.length === 0 ? (
                <div className="flex h-32 items-center justify-center text-gray-400">
                  暂无收款数据
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                  {stats.paymentMethodStats.map((item) => (
                    <div key={item.method} className="rounded-lg bg-gray-50 p-4 text-center">
                      <p className="text-sm text-gray-500">{item.method}</p>
                      <p className="mt-2 text-xl font-bold text-gray-900">
                        ¥{formatMoney(item.amount)}
                      </p>
                    </div>
                  ))}
                  {(['现金', '微信', '支付宝', '银行卡', '挂账'] as const).filter(
                    (m) => !stats.paymentMethodStats.find((s) => s.method === m)
                  ).map((method) => (
                    <div key={method} className="rounded-lg bg-gray-50 p-4 text-center">
                      <p className="text-sm text-gray-500">{method}</p>
                      <p className="mt-2 text-xl font-bold text-gray-300">
                        ¥0.00
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">
                {year}年{month}月 每日营收趋势
              </h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={revenueChartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="日期" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(value: number) => [`¥${value.toFixed(2)}`, '营收']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="营收"
                      stroke="#1e3a5f"
                      strokeWidth={2}
                      dot={{ fill: '#1e3a5f', strokeWidth: 2, r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
