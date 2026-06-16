import { useMemo } from 'react';
import { Printer } from 'lucide-react';
import type { RepairOrder } from '@/types';
import { formatMoney, formatDate, numberToChinese } from '@/utils/format';
import { cn } from '@/lib/utils';

interface RepairReceiptProps {
  repairOrder: RepairOrder & { ownerName?: string; orderNo?: string };
  className?: string;
  printCount?: number;
  isFirstPrint?: boolean;
}

function ReceiptContent({
  repairOrder,
  printCount: propPrintCount,
  isFirstPrint: propIsFirstPrint,
}: {
  repairOrder: RepairReceiptProps['repairOrder'];
  printCount?: number;
  isFirstPrint?: boolean;
}) {
  const partsTotal = useMemo(() => {
    return repairOrder.items.reduce((sum, item) => sum + item.subtotal, 0);
  }, [repairOrder.items]);

  const isPaid = repairOrder.status === '已完成';
  const isVoided = repairOrder.status === '已作废';
  const printCount = propPrintCount !== undefined ? propPrintCount : (repairOrder.printCount || 0);
  const isFirstPrint = propIsFirstPrint !== undefined ? propIsFirstPrint : printCount === 0;
  const isReprint = !isFirstPrint && printCount > 0;

  return (
    <div className="relative">
      {isVoided && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="text-red-600 text-8xl font-bold opacity-40" style={{ transform: 'rotate(-15deg)' }}>
            作 废
          </div>
        </div>
      )}

      {isVoided && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 mb-4 rounded relative z-10">
          <div className="font-bold">此单据已作废</div>
          <div className="text-sm mt-1">作废原因：{repairOrder.voidReason || '-'}</div>
          <div className="text-sm">作废时间：{repairOrder.voidedAt ? formatDate(repairOrder.voidedAt, true) : '-'}</div>
        </div>
      )}

      <div className="relative">
        {isReprint && (
          <div className="absolute top-0 right-0 z-10">
            <span className="text-red-500 text-2xl font-bold italic opacity-50">补打</span>
          </div>
        )}

        <div className="text-center border-b border-gray-400 pb-3 mb-4">
          <h1 className="text-2xl font-bold tracking-wider">速修汽车维修中心</h1>
          <p className="text-xs mt-1 text-gray-700">地址：北京市朝阳区汽修路88号</p>
          <p className="text-xs text-gray-700">电话：010-88888888</p>
        </div>

        <h2 className="text-xl font-bold text-center mb-4">汽车维修单</h2>
      </div>

      <table className="w-full text-sm mb-4 border-collapse">
        <tbody>
          <tr>
            <td className="border border-gray-400 px-2 py-1 font-medium w-1/4">车牌号</td>
            <td className="border border-gray-400 px-2 py-1 w-1/4">{repairOrder.plateNumber}</td>
            <td className="border border-gray-400 px-2 py-1 font-medium w-1/4">车主电话</td>
            <td className="border border-gray-400 px-2 py-1 w-1/4">{repairOrder.ownerPhone}</td>
          </tr>
          <tr>
            <td className="border border-gray-400 px-2 py-1 font-medium">车主姓名</td>
            <td className="border border-gray-400 px-2 py-1">{repairOrder.ownerName || '-'}</td>
            <td className="border border-gray-400 px-2 py-1 font-medium">维修日期</td>
            <td className="border border-gray-400 px-2 py-1">{formatDate(repairOrder.repairDate)}</td>
          </tr>
          <tr>
            <td className="border border-gray-400 px-2 py-1 font-medium">单据编号</td>
            <td className="border border-gray-400 px-2 py-1" colSpan={3}>
              {repairOrder.orderNo || repairOrder.id}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mb-4">
        <div className="text-sm font-medium mb-1">故障描述：</div>
        <div className="border border-gray-400 px-2 py-2 text-sm min-h-12">
          {repairOrder.faultDescription || '-'}
        </div>
      </div>

      <div className="mb-4">
        <div className="text-sm font-medium mb-1">配件明细：</div>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-400 px-1 py-1 font-medium w-8">序号</th>
              <th className="border border-gray-400 px-1 py-1 font-medium">配件名称</th>
              <th className="border border-gray-400 px-1 py-1 font-medium">规格</th>
              <th className="border border-gray-400 px-1 py-1 font-medium w-10">单位</th>
              <th className="border border-gray-400 px-1 py-1 font-medium w-12">数量</th>
              <th className="border border-gray-400 px-1 py-1 font-medium w-16">单价</th>
              <th className="border border-gray-400 px-1 py-1 font-medium w-16">金额</th>
            </tr>
          </thead>
          <tbody>
            {repairOrder.items.length > 0 ? (
              repairOrder.items.map((item, index) => (
                <tr key={item.id}>
                  <td className="border border-gray-400 px-1 py-1 text-center">{index + 1}</td>
                  <td className="border border-gray-400 px-1 py-1">{item.partName}</td>
                  <td className="border border-gray-400 px-1 py-1">{item.partSpec}</td>
                  <td className="border border-gray-400 px-1 py-1 text-center">{item.partUnit || '-'}</td>
                  <td className="border border-gray-400 px-1 py-1 text-center">{item.quantity}</td>
                  <td className="border border-gray-400 px-1 py-1 text-right">{formatMoney(item.unitPrice)}</td>
                  <td className="border border-gray-400 px-1 py-1 text-right">{formatMoney(item.subtotal)}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border border-gray-400 px-1 py-1 text-center" colSpan={7}>
                  暂无配件明细
                </td>
              </tr>
            )}
            {Array.from({ length: Math.max(0, 5 - repairOrder.items.length) }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
                <td className="border border-gray-400 px-1 py-3"></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-6">
        <table className="w-full text-sm border-collapse">
          <tbody>
            <tr>
              <td className="border border-gray-400 px-2 py-1 font-medium w-1/4">配件总金额</td>
              <td className="border border-gray-400 px-2 py-1 w-1/4 text-right">
                ¥ {formatMoney(partsTotal)}
              </td>
              <td className="border border-gray-400 px-2 py-1 font-medium w-1/4">工时费</td>
              <td className="border border-gray-400 px-2 py-1 w-1/4 text-right">
                ¥ {formatMoney(repairOrder.laborFee)}
              </td>
            </tr>
            <tr>
              <td className="border border-gray-400 px-2 py-1 font-medium">总金额</td>
              <td className="border border-gray-400 px-2 py-1 text-right font-bold" colSpan={3}>
                ¥ {formatMoney(repairOrder.totalAmount)}
              </td>
            </tr>
            <tr>
              <td className="border border-gray-400 px-2 py-1 font-medium">大写金额</td>
              <td className="border border-gray-400 px-2 py-1" colSpan={3}>
                {numberToChinese(repairOrder.totalAmount)}
              </td>
            </tr>
            <tr>
              <td className="border border-gray-400 px-2 py-1 font-medium">付款状态</td>
              <td
                className="border border-gray-400 px-2 py-1 font-medium"
                colSpan={3}
              >
                <span className={isPaid ? 'text-green-600' : 'text-orange-600'}>
                  {isPaid ? '已收款' : '待付款'}
                </span>
                {isPaid && repairOrder.paidAt && (
                  <span className="ml-4 text-gray-600 font-normal">
                    收款时间：{formatDate(repairOrder.paidAt, true)}
                  </span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-6 text-center text-xs text-gray-500">
        打印次数：第 {printCount} 次
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 text-sm">
        <div>
          <div className="mb-8">客户签名：</div>
          <div className="border-t border-gray-400 pt-1 text-xs text-gray-600">日期：____________</div>
        </div>
        <div>
          <div className="mb-8">经办人签名：</div>
          <div className="border-t border-gray-400 pt-1 text-xs text-gray-600">日期：____________</div>
        </div>
        <div className="text-right">
          <div className="mb-8 text-xs text-gray-600">（盖章有效）</div>
        </div>
      </div>
    </div>
  );
}

export default function RepairReceipt({
  repairOrder,
  className,
  printCount,
  isFirstPrint,
}: RepairReceiptProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={cn('w-full', className)}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { margin: 0; padding: 0; }
          @page { size: A5; margin: 10mm; }
        }
        @media screen {
          .print-only { display: none !important; }
        }
      `}</style>

      <div className="no-print mb-4 flex justify-end">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Printer className="h-4 w-4" />
          打印
        </button>
      </div>

      <div
        className="print-only mx-auto bg-white p-6 shadow-sm"
        style={{ width: '148mm', minHeight: '210mm' }}
      >
        <ReceiptContent
          repairOrder={repairOrder}
          printCount={printCount}
          isFirstPrint={isFirstPrint}
        />
      </div>

      <div
        className="mx-auto bg-white p-6 shadow-sm no-print"
        style={{ width: '148mm', minHeight: '210mm' }}
      >
        <ReceiptContent
          repairOrder={repairOrder}
          printCount={printCount}
          isFirstPrint={isFirstPrint}
        />
      </div>
    </div>
  );
}
