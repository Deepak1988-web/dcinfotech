import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Badge } from './Badge';
import { Button } from './Button';
import { ThemeToggle } from './ThemeToggle';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" className="h-10 w-10 px-0 lg:hidden">
          <Menu size={18} />
        </Button>
        <div>
          <h1 className="text-base font-black text-slate-950 dark:text-white sm:text-lg">Referral Management</h1>
          <p className="hidden text-xs font-medium text-slate-500 dark:text-slate-400 sm:block">Customers, referrals, and point reports</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <div className="hidden items-center gap-2 rounded-md border border-slate-200 px-3 py-2 dark:border-slate-800 md:flex">
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{user?.name}</span>
          {user ? <Badge tone={user.role === 'admin' ? 'blue' : 'neutral'}>{user.role}</Badge> : null}
        </div>
        <Button variant="secondary" onClick={handleLogout}>
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
