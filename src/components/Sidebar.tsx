import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import { Users, UserRoundSearch } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Sidebar() {
  const { user } = useAuth();
  const items = [
    { label: 'Customers', href: '/customers', icon: UserRoundSearch, visible: true },
    { label: 'Users', href: '/users', icon: Users, visible: user?.role === 'admin' },
  ];

  return (
    <aside className="hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 lg:block">
      <div className="flex h-16 items-center border-b border-slate-200 px-6 dark:border-slate-800">
        <div>
          <p className="text-lg font-black text-slate-950 dark:text-white">ReferralOps</p>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Admin dashboard</p>
        </div>
      </div>
      <nav className="space-y-1 p-4">
        {items
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition',
                    isActive
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900',
                  )
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
      </nav>
    </aside>
  );
}
