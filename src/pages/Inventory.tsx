import { useMemo, useState } from 'react';
import { Search, Plus, Package, ArrowDownToLine, Pencil, AlertTriangle, Eye } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Part } from '@/types';
import { cn } from '@/lib/utils';
import PartFormModal from '@/components/PartFormModal';
import StockInModal from '@/components/StockInModal';
import PartDetailModal from '@/components/PartDetailModal';
import Empty from '@/components/Empty';

export default function Inventory() {
  const parts = useStore((s) => s.parts);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部分类');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [stockInModalOpen, setStockInModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Part | null>(null);
  const [stockInPart, setStockInPart] = useState<Part | null>(null);
  const [detailPart, setDetailPart] = useState<Part | null>(null);

  const categories = useMemo(() => {
    const set = new Set(parts.map((p) => p.category));
    return ['全部分类', ...Array.from(set)];
  }, [parts]);

  const filteredParts = useMemo(() => {
    return parts.filter((part) => {
      const matchKeyword = part.name.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchCategory =
        selectedCategory === '全部分类' || part.category === selectedCategory;
      return matchKeyword && matchCategory;
    });
  }, [parts, searchKeyword, selectedCategory]);

  const handleAdd = () => {
    setEditingPart(null);
    setFormModalOpen(true);
  };

  const handleEdit = (part: Part) => {
    setEditingPart(part);
    setFormModalOpen(true);
  };

  const handleStockIn = (part: Part) => {
    setStockInPart(part);
    setStockInModalOpen(true);
  };

  const handleDetail = (part: Part) => {
    setDetailPart(part);
    setDetailModalOpen(true);
  };

  const getStockProgress = (stock: number, minStock: number) => {
    if (minStock <= 0) return 100;
    return Math.min(100, (stock / (minStock * 2)) * 100);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">配件库存管理</h1>
          <p className="mt-1 text-sm text-gray-500">管理维修配件的库存信息</p>
        </div>

        <div className="mb-6 flex flex-col gap-4 rounded-lg bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索配件名称..."
                className="w-full rounded-md border border-gray-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary sm:max-w-40"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleAdd}
            className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            <Plus size={18} />
            新增配件
          </button>
        </div>

        {filteredParts.length === 0 ? (
          <Empty />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredParts.map((part) => {
              const isLowStock = part.stock < part.minStock;
              const progress = getStockProgress(part.stock, part.minStock);

              return (
                <div
                  key={part.id}
                  className={cn(
                    'flex flex-col rounded-lg border bg-white shadow-sm transition-shadow hover:shadow-md',
                    isLowStock && 'border-danger bg-red-50'
                  )}
                >
                  <div className="border-b px-4 py-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="truncate text-base font-semibold text-gray-900">
                          {part.name}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-gray-500">
                          {part.spec}
                        </p>
                      </div>
                      {isLowStock && (
                        <span
                          className="ml-2 flex-shrink-0 rounded-full bg-danger/10 p-1 text-danger"
                          title="库存不足"
                        >
                          <AlertTriangle size={16} />
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        'mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium',
                        isLowStock
                          ? 'bg-danger/20 text-danger'
                          : 'bg-primary/10 text-primary'
                      )}
                    >
                      <Package size={12} className="mr-1 inline -mt-0.5" />
                      {part.category}
                    </span>
                  </div>

                  <div className="flex-1 space-y-3 px-4 py-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-gray-500">当前库存</span>
                      <span
                        className={cn(
                          'text-2xl font-bold',
                          isLowStock ? 'text-danger' : 'text-primary'
                        )}
                      >
                        {part.stock}
                        <span className="ml-1 text-sm font-normal text-gray-500">
                          {part.unit}
                        </span>
                      </span>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-gray-500">
                        <span>库存进度</span>
                        <span>最低库存: {part.minStock}{part.unit}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            isLowStock ? 'bg-danger' : 'bg-success'
                          )}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">销售单价</span>
                      <span className="font-medium text-gray-900">
                        ¥{part.salePrice.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t px-4 py-3">
                    <button
                      onClick={() => handleDetail(part)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
                    >
                      <Eye size={16} />
                      详情
                    </button>
                    <button
                      onClick={() => handleStockIn(part)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md border border-success bg-success/5 px-3 py-1.5 text-sm font-medium text-success hover:bg-success/10"
                    >
                      <ArrowDownToLine size={16} />
                      入库
                    </button>
                    <button
                      onClick={() => handleEdit(part)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-md border border-primary bg-primary/5 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10"
                    >
                      <Pencil size={16} />
                      编辑
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PartFormModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        editPart={editingPart}
      />
      <StockInModal
        open={stockInModalOpen}
        onClose={() => setStockInModalOpen(false)}
        part={stockInPart}
      />
      <PartDetailModal
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        part={detailPart}
      />
    </div>
  );
}
