import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LockKeyhole, User } from 'lucide-react';
import { Button } from '../components/Button';
import { Field, Input } from '../components/Form';
import { ErrorState } from '../components/Status';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/customers" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Username and password are required.');
      return;
    }

    setLoading(true);
    try {
      await login(username, password);
      navigate('/customers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to login.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950 dark:bg-slate-950 dark:text-white">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-4 py-10">
        <div className="grid w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="hidden bg-slate-950 p-10 text-white dark:bg-slate-100 dark:text-slate-950 lg:flex lg:flex-col lg:justify-between">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-sky-300 dark:text-sky-700">ReferralOps</p>
              <h1 className="mt-4 max-w-lg text-4xl font-black leading-tight">Customer referrals and point reports in one focused workspace.</h1>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['Customers', 'Referrals', 'Reports'].map((item) => (
                <div key={item} className="rounded-md border border-white/15 p-4 text-sm font-bold dark:border-slate-300">
                  {item}
                </div>
              ))}
            </div>
          </section>
          <section className="p-6 sm:p-10">
            <div className="mb-8">
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Admin login</p>
              <h2 className="mt-2 text-3xl font-black">Sign in</h2>
            </div>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {error ? <ErrorState message={error} /> : null}
              <Field label="Username">
                <div className="relative">
                  <User className="absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" />
                </div>
              </Field>
              <Field label="Password">
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
                </div>
              </Field>
              <Button className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Login'}
              </Button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
