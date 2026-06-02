import { Outlet, NavLink } from 'react-router-dom';
import { Users, UserRoundSearch } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function Layout() {
  const { user } = useAuth();
  const mobileItems = [
    { label: 'Customers', href: '/customers', icon: UserRoundSearch, visible: true },
    { label: 'Users', href: '/users', icon: Users, visible: user?.role === 'admin' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main className="flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
          <nav className="grid grid-cols-2 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 lg:hidden">
            {mobileItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center justify-center gap-2 px-3 py-3 text-sm font-bold',
                        isActive ? 'text-slate-950 dark:text-white' : 'text-slate-500 dark:text-slate-400',
                      )
                    }
                  >
                    <Icon size={17} />
                    {item.label}
                  </NavLink>
                );
              })}
          </nav>
        </div>
      </div>
    </div>
  );
}
