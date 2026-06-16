import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Wallet, Search, Eye, Receipt, Banknote, CreditCard, Clock, Calendar, User, Car } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { formatDate, formatMoney } from '@/utils/format';
import type { PaymentMethod } from '@/types';

const PAYMENT_METHODS: { value: PaymentMethod | '全部'; label: string; icon: React.ReactNode; color: string }[] = [
  { value: '全部', label: '全部方式', icon: <Wallet size={20} />, color: 'bg-blue-500' },
  { value: '现金', label: '现金', icon: <Banknote size={20} />, color: 'bg-green-500' },
  { value: '微信', label: '微信', icon: <Receipt size={20} />, color: 'bg-emerald-500' },
  { value: '支付宝', label: '支付宝', icon: <Receipt size={20} />, color: 'bg-sky-500' },
  { value: '银行卡', label: '银行卡', icon: <CreditCard size={20} />, color: 'bg-purple-500' },
  { value: '挂账', label: '挂账', icon: <Clock size={20} />, color: 'bg-orange-500' },
];

const STAT_METHODS: { method: PaymentMethod; icon: React.ReactNode; bgColor: string; textColor: string }[] = [
  { method: '现金', icon: <Banknote size={24} />, bgColor: 'bg-green-100', textColor: 'text-green-600' },
  { method: '微信', icon: <Receipt size={24} />, bgColor: 'bg-emerald-100', textColor: 'text-emerald-600' },
  { method: '支付宝', icon: <Receipt size={24} />, bgColor: 'bg-sky-100', textColor: 'text-sky-600' },
  { method: '银行卡', icon: <CreditCard size={24} />, bgColor: 'bg-purple-100', textColor: 'text-purple-600' },
  { method: '挂账', icon: <Clock size={24} />, bgColor: 'bg-orange-100', textColor: 'text-orange-600' },
];

export default function PaymentRecords() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const getPaymentRecords = useStore((s) => s.getPaymentRecords);

  const now = new Date();
  const urlYear = searchParams.get('year');
  const urlMonth = searchParams.get('month');

  const [year, setYear] = useState(urlYear ? Number(urlYear) : now.getFullYear());
  const [month, setMonth] = useState(urlMonth ? Number(urlMonth) : now.getMonth() + 1);
  const [method, setMethod] = useState<PaymentMethod | '全部'>('全部');
  const [plateNumber, setPlateNumber] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    year: urlYear ? Number(urlYear) : now.getFullYear(),
    month: urlMonth ? Number(urlMonth) : now.getMonth() + 1,
    method: '全部' as PaymentMethod | '全部',
    plateNumber: '',
    ownerName: '',
    startDate: '',
    endDate: '',
  });

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => current - i);
  }, []);

  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  useEffect(() => {
    if (urlYear || urlMonth) {
      setAppliedFilters({
        year: urlYear ? Number(urlYear) : now.getFullYear(),
        month: urlMonth ? Number(urlMonth) : now.getMonth() + 1,
        method: '全部',
        plateNumber: '',
        ownerName: '',
        startDate: '',
        endDate: '',
      });
    }
  }, [urlYear, urlMonth]);

  const records = useMemo(() => {
    return getPaymentRecords({
      year: appliedFilters.year,
      month: appliedFilters.month,
      method: appliedFilters.method === '全部' ? undefined : appliedFilters.method,
      plateNumber: appliedFilters.plateNumber || undefined,
      ownerName: appliedFilters.ownerName || undefined,
      startDate: appliedFilters.startDate || undefined,
      endDate: appliedFilters.endDate || undefined,
    });
  }, [getPaymentRecords, appliedFilters]);

  const methodStats = useMemo(() => {
    const monthRecords = getPaymentRecords({
      year: appliedFilters.year,
      month: appliedFilters.month,
    });
    const statsMap = new Map<PaymentMethod, number>();
    monthRecords.forEach((r) => {
      const current = statsMap.get(r.method) || 0;
      statsMap.set(r.method, current + r.amount);
    });
    return STAT_METHODS.map((item) => ({
      ...item,
      amount: statsMap.get(item.method) || 0,
    }));
  }, [getPaymentRecords, appliedFilters.year, appliedFilters.month]);

  const summary = useMemo(() => {
    const totalCount = records.length;
    const totalAmount = records.reduce((sum, r) => sum + r.amount, 0);
    return { totalCount, totalAmount };
  }, [records]);

  const handleSearch = () => {
    setAppliedFilters({ year, month, method, plateNumber, ownerName, startDate, endDate });
    if (year || month) {
      const params: Record<string, string> = {};
      if (year) params.year = String(year);
      if (month) params.month = String(month);
      setSearchParams(params);
    }
  };

  const handleReset = () => {
    const now = new Date();
    const resetYear = now.getFullYear();
    const resetMonth = now.getMonth() + 1;
    setYear(resetYear);
    setMonth(resetMonth);
    setMethod('全部');
    setPlateNumber('');
    setOwnerName('');
    setStartDate('');
    setEndDate('');
    setAppliedFilters({
      year: resetYear,
      month: resetMonth,
      method: '全部',
      plateNumber: '',
      ownerName: '',
      startDate: '',
      endDate: '',
    });
    setSearchParams({});
  };

  const handleViewRecord = (record: any) => {
    if (record.repairOrderId.startsWith('purchase-')) {
      const purchaseId = record.repairOrderId.replace('purchase-', '');
      navigate(`/purchase-orders/${purchaseId}`);
    } else {
      navigate(`/repairs/${record.repairOrderId}`);
    }
  };

  const getMethodBadgeClass = (m: PaymentMethod) => {
    switch (m) {
      case '现金':
        return 'bg-green-100 text-green-800';
      case '微信':
        return 'bg-emerald-100 text-emerald-800';
      case '支付宝':
        return 'bg-sky-100 text-sky-800';
      case '银行卡':
        return 'bg-purple-100 text-purple-800';
      case '挂账':
        return 'bg-orange-100 text-orange-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">收款记录</h1>
          <p className="mt-1 text-sm text-gray-500">查看和管理所有收款记录</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                年份
              </label>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}年
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                月份
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                {months.map((m) => (
                  <option key={m} value={m}>
                    {m}月
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <Car size={14} />
                车牌号
              </label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="请输入车牌号"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <User size={14} />
                车主姓名
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="请输入车主姓名"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                收款方式
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod | '全部')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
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
            <div className="lg:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <Calendar size={14} />
                收款日期范围
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-gray-400">至</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          {methodStats.map((stat) => (
            <div key={stat.method} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className={cn('rounded-full p-2.5', stat.bgColor)}>
                  <div className={stat.textColor}>{stat.icon}</div>
                </div>
                <span className="text-sm font-medium text-gray-600">{stat.method}</span>
              </div>
              <p className="text-xl font-bold text-gray-900">
                ¥{formatMoney(stat.amount)}
              </p>
            </div>
          ))}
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
                    收款时间
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    车牌号/单号
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    车主/供应商
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    收款金额
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    收款方式
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    备注
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-gray-500">
                      暂无收款记录
                    </td>
                  </tr>
                ) : (
                  records.map((record, index) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(record.createdAt, true)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {record.plateNumber}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.ownerName || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                        ¥{formatMoney(record.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                            getMethodBadgeClass(record.method)
                          )}
                        >
                          {record.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {record.note || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <button
                          onClick={() => handleViewRecord(record)}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          {record.repairOrderId.startsWith('purchase-') ? '查看采购单' : '查看维修单'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {records.length > 0 && (
                <tfoot className="bg-gray-50 border-t border-gray-200">
                  <tr>
                    <td colSpan={3} className="px-4 py-3 text-sm font-semibold text-gray-700">
                      收款笔数：{summary.totalCount} 笔
                    </td>
                    <td colSpan={5} className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">
                      收款总金额：<span className="text-blue-600 text-lg">¥{formatMoney(summary.totalAmount)}</span>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
