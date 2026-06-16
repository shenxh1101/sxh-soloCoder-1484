import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Part } from '@/types';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';

interface PartFormModalProps {
  open: boolean;
  onClose: () => void;
  editPart?: Part | null;
}

const UNIT_OPTIONS = ['个', '副', '桶', '套', '条'];
const CATEGORY_OPTIONS = [
  '制动系统',
  '油品',
  '点火系统',
  '滤清器',
  '轮胎',
  '电气系统',
  '外观配件',
  '其他',
];

const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export default function PartFormModal({ open, onClose, editPart }: PartFormModalProps) {
  const addPart = useStore((s) => s.addPart);
  const updatePart = useStore((s) => s.updatePart);

  const [formData, setFormData] = useState({
    name: '',
    spec: '',
    category: CATEGORY_OPTIONS[0],
    unit: UNIT_OPTIONS[0],
    stock: 0,
    minStock: 0,
    costPrice: 0,
    salePrice: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!editPart;

  useEffect(() => {
    if (open) {
      if (editPart) {
        setFormData({
          name: editPart.name,
          spec: editPart.spec,
          category: editPart.category,
          unit: editPart.unit,
          stock: editPart.stock,
          minStock: editPart.minStock,
          costPrice: editPart.costPrice,
          salePrice: editPart.salePrice,
        });
      } else {
        setFormData({
          name: '',
          spec: '',
          category: CATEGORY_OPTIONS[0],
          unit: UNIT_OPTIONS[0],
          stock: 0,
          minStock: 0,
          costPrice: 0,
          salePrice: 0,
        });
      }
      setErrors({});
    }
  }, [open, editPart]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = '请输入配件名称';
    if (!formData.spec.trim()) newErrors.spec = '请输入规格型号';
    if (formData.stock < 0) newErrors.stock = '库存不能为负数';
    if (formData.minStock < 0) newErrors.minStock = '最低库存不能为负数';
    if (formData.costPrice < 0) newErrors.costPrice = '成本价不能为负数';
    if (formData.salePrice < 0) newErrors.salePrice = '销售价不能为负数';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const now = new Date().toISOString();
    if (isEdit && editPart) {
      const updatedPart: Part = {
        ...editPart,
        ...formData,
        updatedAt: now,
      };
      updatePart(updatedPart);
    } else {
      const newPart: Part = {
        id: generateId(),
        ...formData,
        createdAt: now,
        updatedAt: now,
      };
      addPart(newPart);
    }
    onClose();
  };

  const handleChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {isEdit ? '编辑配件' : '新增配件'}
          </h3>
          <button
            onClick={onClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.name
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
                placeholder="请输入配件名称"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-500">{errors.name}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                规格型号 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.spec}
                onChange={(e) => handleChange('spec', e.target.value)}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.spec
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
                placeholder="请输入规格型号"
              />
              {errors.spec && (
                <p className="mt-1 text-xs text-red-500">{errors.spec}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                分类
              </label>
              <select
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                单位
              </label>
              <select
                value={formData.unit}
                onChange={(e) => handleChange('unit', e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                当前库存
              </label>
              <input
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => handleChange('stock', Number(e.target.value))}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.stock
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
              />
              {errors.stock && (
                <p className="mt-1 text-xs text-red-500">{errors.stock}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                最低库存
              </label>
              <input
                type="number"
                min="0"
                value={formData.minStock}
                onChange={(e) => handleChange('minStock', Number(e.target.value))}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.minStock
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
              />
              {errors.minStock && (
                <p className="mt-1 text-xs text-red-500">{errors.minStock}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                成本价 (元)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.costPrice}
                onChange={(e) => handleChange('costPrice', Number(e.target.value))}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.costPrice
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
              />
              {errors.costPrice && (
                <p className="mt-1 text-xs text-red-500">{errors.costPrice}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                销售价 (元)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.salePrice}
                onChange={(e) => handleChange('salePrice', Number(e.target.value))}
                className={cn(
                  'w-full rounded-md border px-3 py-2 text-sm outline-none transition-colors',
                  errors.salePrice
                    ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-300 focus:border-primary focus:ring-1 focus:ring-primary'
                )}
              />
              {errors.salePrice && (
                <p className="mt-1 text-xs text-red-500">{errors.salePrice}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
