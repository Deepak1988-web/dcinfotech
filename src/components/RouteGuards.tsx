import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RequireRole({ role }: { role: UserRole }) {
  const { user } = useAuth();
  return user?.role === role ? <Outlet /> : <Navigate to="/customers" replace />;
}
