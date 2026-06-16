import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertCircle,
  ChevronRight,
  Package,
  ShoppingCart,
  CreditCard,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatMoney } from '@/utils/format';
import type { ReconciliationStats } from '@/types';

export default function Reconciliation() {
  const navigate = useNavigate();
  const { getMonthlyReconciliationList } = useStore();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => current - i);
  }, []);

  const monthlyData = useMemo(() => {
    return getMonthlyReconciliationList(selectedYear);
  }, [selectedYear, getMonthlyReconciliationList]);

  const yearSummary = useMemo(() => {
    return monthlyData.reduce(
      (acc, month) => ({
        repairOutAmount: acc.repairOutAmount + month.repairOutAmount,
        repairOutCost: acc.repairOutCost + month.repairOutCost,
        purchaseInAmount: acc.purchaseInAmount + month.purchaseInAmount,
        totalRevenue: acc.totalRevenue + month.totalRevenue,
        paidRevenue: acc.paidRevenue + month.paidRevenue,
        unpaidRevenue: acc.unpaidRevenue + month.unpaidRevenue,
        stockChange: acc.stockChange + month.stockChange,
        grossProfit: acc.grossProfit + month.grossProfit,
      }),
      {
        repairOutAmount: 0,
        repairOutCost: 0,
        purchaseInAmount: 0,
        totalRevenue: 0,
        paidRevenue: 0,
        unpaidRevenue: 0,
        stockChange: 0,
        grossProfit: 0,
      }
    );
  }, [monthlyData]);

  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

  const navigateToDebtLedger = (monthIndex: number) => {
    navigate(`/debt-ledger?month=${selectedYear}-${String(monthIndex + 1).padStart(2, '0')}`);
  };

  const navigateToStockLogs = (monthIndex: number) => {
    navigate(`/stock-logs?year=${selectedYear}&month=${monthIndex + 1}`);
  };

  const navigateToPaymentRecords = (monthIndex: number) => {
    navigate(`/payment-records?year=${selectedYear}&month=${monthIndex + 1}`);
  };

  const renderMonthRow = (monthData: ReconciliationStats, index: number) => {
    const hasUnpaid = monthData.unpaidRevenue > 0;
    const hasLargePurchase = monthData.purchaseInAmount > monthData.totalRevenue * 0.5;
    const hasLowProfit = monthData.grossProfit < monthData.totalRevenue * 0.2 && monthData.totalRevenue > 0;

    return (
      <tr key={monthData.month} className="hover:bg-gray-50">
        <td className="px-4 py-4">
          <span className="font-semibold text-gray-900">{months[index]}</span>
        </td>
        <td className="px-4 py-4 text-right">
          <div className="font-medium text-gray-900">¥{formatMoney(monthData.repairOutAmount)}</div>
          <div className="text-xs text-gray-500">成本: ¥{formatMoney(monthData.repairOutCost)}</div>
        </td>
        <td className="px-4 py-4 text-right">
          <button
            onClick={() => navigateToStockLogs(index)}
            className="text-gray-900 hover:text-blue-600 font-medium flex items-center gap-1 ml-auto"
          >
            ¥{formatMoney(monthData.purchaseInAmount)}
            {hasLargePurchase && <AlertCircle size={14} className="text-orange-500" />}
          </button>
        </td>
        <td className="px-4 py-4 text-right">
          <div className="font-semibold text-blue-600">¥{formatMoney(monthData.totalRevenue)}</div>
          <div className="text-xs text-gray-500">
            毛利: ¥{formatMoney(monthData.grossProfit)}
            {hasLowProfit && <AlertCircle size={12} className="inline ml-1 text-orange-500" />}
          </div>
        </td>
        <td className="px-4 py-4 text-right">
          <button
            onClick={() => navigateToPaymentRecords(index)}
            className="text-green-600 hover:text-green-700 font-medium flex items-center gap-1 ml-auto"
          >
            <ArrowUpRight size={14} />
            ¥{formatMoney(monthData.paidRevenue)}
          </button>
        </td>
        <td className="px-4 py-4 text-right">
          {hasUnpaid ? (
            <button
              onClick={() => navigateToDebtLedger(index)}
              className="text-red-600 hover:text-red-700 font-medium flex items-center gap-1 ml-auto"
            >
              <ArrowDownRight size={14} />
              ¥{formatMoney(monthData.unpaidRevenue)}
            </button>
          ) : (
            <span className="text-gray-400">-</span>
          )}
        </td>
        <td className="px-4 py-4 text-right">
          <span
            className={`font-medium ${
              monthData.stockChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {monthData.stockChange >= 0 ? '+' : ''}¥{formatMoney(monthData.stockChange)}
          </span>
        </td>
      </tr>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">库存财务对账</h1>
            <p className="mt-1 text-sm text-gray-500">
              每月库存出入库与应收实收欠款对比
            </p>
          </div>
          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              年份
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}年
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="rounded-full bg-blue-100 p-2.5">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-sm font-medium text-gray-600">全年营业收入</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">
              ¥{formatMoney(yearSummary.totalRevenue)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="rounded-full bg-green-100 p-2.5">
                <CreditCard className="w-5 h-5 text-green-600" />
              </div>
              <span className="text-sm font-medium text-gray-600">已收款</span>
            </div>
            <p className="text-2xl font-bold text-green-600">
              ¥{formatMoney(yearSummary.paidRevenue)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="rounded-full bg-red-100 p-2.5">
                <DollarSign className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-sm font-medium text-gray-600">应收账款</span>
            </div>
            <p className="text-2xl font-bold text-red-600">
              ¥{formatMoney(yearSummary.unpaidRevenue)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="rounded-full bg-purple-100 p-2.5">
                <ShoppingCart className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-sm font-medium text-gray-600">采购总额</span>
            </div>
            <p className="text-2xl font-bold text-purple-600">
              ¥{formatMoney(yearSummary.purchaseInAmount)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Package className="w-4 h-4" />
              全年汇总
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">维修配件销售额</span>
                <span className="font-medium text-gray-900">
                  ¥{formatMoney(yearSummary.repairOutAmount)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">维修配件成本</span>
                <span className="font-medium text-gray-900">
                  ¥{formatMoney(yearSummary.repairOutCost)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">采购入库额</span>
                <span className="font-medium text-gray-900">
                  ¥{formatMoney(yearSummary.purchaseInAmount)}
                </span>
              </div>
              <div className="border-t pt-3 flex justify-between items-center">
                <span className="text-gray-700 font-medium">库存变动</span>
                <span
                  className={`font-bold ${
                    yearSummary.stockChange >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {yearSummary.stockChange >= 0 ? '+' : ''}
                  ¥{formatMoney(yearSummary.stockChange)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700 font-medium">毛利总额</span>
                <span className="font-bold text-blue-600">
                  ¥{formatMoney(yearSummary.grossProfit)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              对账说明
            </h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>维修配件销售额</strong>：当月维修单中配件部分的总售价</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>采购入库额</strong>：当月采购单中已入库配件的总进价，点击可跳转到库存流水</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>营业收入</strong>：当月维修单总金额（含工时费）</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>已收款</strong>：当月标记为已完成的维修单总金额，点击可跳转到收款记录</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>应收账款</strong>：当月待付款的维修单总金额，点击可跳转到欠款台账</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-500 mt-1">•</span>
                <span><strong>库存变动</strong>：入库金额 - 出库成本，正值表示库存增加</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">月度对账明细</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    月份
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    维修出库(售价)
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    采购入库(进价)
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    营业收入
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    实收
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    欠款
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    库存变动
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {monthlyData.map((month, index) => renderMonthRow(month, index))}
              </tbody>
              <tfoot className="bg-gray-50 border-t-2 border-gray-300">
                <tr>
                  <td className="px-4 py-4 font-semibold text-gray-900">合计</td>
                  <td className="px-4 py-4 text-right font-semibold text-gray-900">
                    ¥{formatMoney(yearSummary.repairOutAmount)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-gray-900">
                    ¥{formatMoney(yearSummary.purchaseInAmount)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-blue-600 text-lg">
                    ¥{formatMoney(yearSummary.totalRevenue)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-green-600">
                    ¥{formatMoney(yearSummary.paidRevenue)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold text-red-600">
                    ¥{formatMoney(yearSummary.unpaidRevenue)}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold">
                    <span
                      className={
                        yearSummary.stockChange >= 0 ? 'text-green-600' : 'text-red-600'
                      }
                    >
                      {yearSummary.stockChange >= 0 ? '+' : ''}
                      ¥{formatMoney(yearSummary.stockChange)}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium mb-1">对账差异提示</p>
              <p>• 如发现采购额远高于销售额，可能存在库存积压或成本过高的情况</p>
              <p>• 毛利率低于20%时建议检查配件定价是否合理</p>
              <p>• 点击表格中带有颜色的金额可直接跳转到对应的明细页面</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
