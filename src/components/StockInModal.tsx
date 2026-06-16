import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Part } from '@/types';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

interface StockInModalProps {
  open: boolean;
  onClose: () => void;
  part: Part | null;
}

const REASON_OPTIONS = ['采购入库', '退货入库', '盘点调整'];

export default function StockInModal({ open, onClose, part }: StockInModalProps) {
  const stockIn = useStore((s) => s.stockIn);

  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<string>(REASON_OPTIONS[0]);
  const [error, setError] = useState<string>('');
  const [supplier, setSupplier] = useState<string>('');
  const [purchaseOrderNo, setPurchaseOrderNo] = useState<string>('');
  const [purchasePrice, setPurchasePrice] = useState<number | ''>('');

  useEffect(() => {
    if (open) {
      setQuantity(1);
      setReason(REASON_OPTIONS[0]);
      setError('');
      setSupplier('');
      setPurchaseOrderNo('');
      setPurchasePrice('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!part) return;

    if (quantity <= 0) {
      setError('入库数量必须大于0');
      return;
    }

    const extra = reason === '采购入库' ? {
      supplier: supplier || undefined,
      purchaseOrderNo: purchaseOrderNo || undefined,
      purchasePrice: purchasePrice !== '' ? Number(purchasePrice) : undefined,
    } : undefined;

    stockIn(part.id, quantity, reason, extra);
    onClose();
  };

  if (!open || !part) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">配件入库</h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">
          <div className="rounded-md bg-gray-50 p-4">
            <div className="mb-2">
              <span className="text-sm text-gray-500">配件名称：</span>
              <span className="font-medium text-gray-900">{part.name}</span>
              <span className="ml-2 text-sm text-gray-500">({part.spec})</span>
            </div>
            <div>
              <span className="text-sm text-gray-500">当前库存：</span>
              <span className="font-medium text-primary">
                {part.stock} {part.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              入库数量 <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => {
                setQuantity(Number(e.target.value));
                setError('');
              }}
              className={cn(
                'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                error
                  ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                  : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
              )}
              placeholder="请输入入库数量"
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              入库原因
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {REASON_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {reason === '采购入库' && (
            <div className="space-y-4 rounded-md bg-blue-50 p-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  供应商
                </label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="请输入供应商名称（选填）"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  进货单号
                </label>
                <input
                  type="text"
                  value={purchaseOrderNo}
                  onChange={(e) => setPurchaseOrderNo(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="请输入进货单号（选填）"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  进货单价 (元)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPurchasePrice(val === '' ? '' : Number(val));
                  }}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  placeholder="请输入进货单价（选填）"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-md bg-success px-4 py-2 text-sm font-medium text-white hover:bg-success/90"
            >
              确认入库
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
