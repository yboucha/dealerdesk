import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@dealerdesk.local');
  const [password, setPassword] = useState('admin123');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white font-semibold">D</div>
            <span className="text-xl font-semibold text-foreground tracking-tight">DealerDesk</span>
          </div>

          <h1 className="text-[32px] font-semibold tracking-tight text-foreground">Welcome back</h1>
          <p className="mt-2 text-sm text-foreground-subtle">Sign in to manage your dealership, inventory, and sales.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@dealerdesk.local" required />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} className="input pr-10" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-subtle hover:text-foreground" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <div className="rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center h-11">
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 rounded-xl border border-line bg-surface p-4">
            <div className="text-[12px] font-medium text-foreground mb-2">Demo account</div>
            <div className="text-[12px] text-foreground-subtle">Email: <span className="text-foreground-muted">admin@dealerdesk.local</span></div>
            <div className="text-[12px] text-foreground-subtle">Password: <span className="text-foreground-muted">admin123</span></div>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex lg:w-[48%] bg-primary p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #7FB8BA 0, transparent 35%), radial-gradient(circle at 80% 30%, #CFE3E3 0, transparent 25%), radial-gradient(circle at 60% 80%, #2A8C8F 0, transparent 35%)' }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full bg-surface/10 border border-white/15 px-3 py-1 text-xs text-white/90">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9FE0C3]" />
            Dealership operations, in one place
          </div>
        </div>
        <div className="relative">
          <h2 className="text-[40px] leading-[1.1] font-semibold text-white tracking-tight max-w-lg">
            A cleaner way to run your car dealership.
          </h2>
          <p className="mt-5 text-[15px] leading-7 text-white/75 max-w-md">
            Track inventory, sales, leads, and appointments with a dashboard built for clarity and speed.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 max-w-lg">
            {[
              { label: 'Inventory tracked', value: '120+' },
              { label: 'Lead sources', value: '4' },
              { label: 'Local & private', value: '100%' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/15 bg-surface/5 p-4 backdrop-blur-sm">
                <div className="text-2xl font-semibold text-white">{s.value}</div>
                <div className="mt-1 text-xs text-white/70">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-white/50">© 2026 DealerDesk. Local demo environment.</div>
      </div>
    </div>
  );
}
