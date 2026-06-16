import { useState, useEffect, ReactNode } from 'react';
import { useLocation, NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Wrench,
  Package,
  BarChart3,
  History,
  CreditCard,
  Wallet,
  ShoppingCart,
  Scale,
} from 'lucide-react';

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
}

const navItems: NavItem[] = [
  { path: '/dashboard', label: '仪表盘', icon: <LayoutDashboard size={20} /> },
  { path: '/repairs', label: '维修记录', icon: <Wrench size={20} /> },
  { path: '/debt-ledger', label: '欠款台账', icon: <CreditCard size={20} /> },
  { path: '/payment-records', label: '收款记录', icon: <Wallet size={20} /> },
  { path: '/purchase-orders', label: '采购管理', icon: <ShoppingCart size={20} /> },
  { path: '/inventory', label: '配件库存', icon: <Package size={20} /> },
  { path: '/stock-logs', label: '库存流水', icon: <History size={20} /> },
  { path: '/reconciliation', label: '对账', icon: <Scale size={20} /> },
  { path: '/reports', label: '统计报表', icon: <BarChart3 size={20} /> },
];

const getPageTitle = (pathname: string): string => {
  if (pathname.startsWith('/purchase-orders/')) {
    return '采购管理';
  }
  const item = navItems.find((item) => item.path === pathname);
  return item ? item.label : '仪表盘';
};

const formatDateTime = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekday = weekdays[date.getDay()];
  return `${year}年${month}月${day}日 ${weekday} ${hours}:${minutes}:${seconds}`;
};

export default function Layout() {
  const location = useLocation();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <aside className="flex flex-col w-60 flex-shrink-0" style={{ backgroundColor: '#1e3a5f' }}>
        <div className="px-6 py-6 border-b border-white/10">
          <h1 className="text-2xl font-bold text-white tracking-wide">速修汽修</h1>
          <p className="text-sm text-white/60 mt-1">维修管理系统</p>
        </div>

        <nav className="flex-1 py-4 px-3">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg text-white/80 transition-all duration-200 hover:bg-white/10 hover:text-white ${
                      isActive ? '!bg-secondary !text-white shadow-lg' : ''
                    }`
                  }
                >
                  {item.icon}
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="px-6 py-4 border-t border-white/10">
          <p className="text-xs text-white/40">© 2026 速修汽修</p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 shadow-sm">
          <h2 className="text-xl font-semibold text-primary">{pageTitle}</h2>
          <div className="text-sm text-gray-500">{formatDateTime(currentTime)}</div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
