import { useEffect, useState } from 'react';
import { Save, Moon, Sun, Building2, User, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useUIStore } from '@/stores/uiStore';

const DEALERSHIP_KEY = 'dd_dealership';

export default function SettingsPage() {
  const { user } = useAuth();
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const [dealership, setDealership] = useState(() => {
    try { return JSON.parse(localStorage.getItem(DEALERSHIP_KEY) || '{}'); } catch { return {}; }
  });
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });

  useEffect(() => { setProfile({ name: user?.name || '', email: user?.email || '' }); }, [user]);

  const saveDealership = (e) => {
    e.preventDefault();
    localStorage.setItem(DEALERSHIP_KEY, JSON.stringify(dealership));
    toast.success('Dealership info saved locally');
  };

  const saveProfile = (e) => {
    e.preventDefault();
    toast.success('Profile display saved locally (demo)');
  };

  const setD = (k) => (e) => setDealership((s) => ({ ...s, [k]: e.target.value }));

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h2 className="text-[16px] font-medium text-foreground">Settings</h2>
        <p className="text-[13px] text-foreground-subtle mt-1">Manage your profile, dealership details, and appearance.</p>
      </div>

      <div className="card card-pad">
        <div className="flex items-center gap-2 mb-5">
          <User size={18} className="text-foreground-subtle" />
          <h3 className="text-[15px] font-medium text-foreground">Profile</h3>
        </div>
        <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={profile.name} onChange={(e) => setProfile((s) => ({ ...s, name: e.target.value }))} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" value={profile.email} disabled />
          </div>
          <div>
            <label className="label">Role</label>
            <input className="input capitalize" value={user?.role?.toLowerCase() || ''} disabled />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="btn-primary"><Save size={15} /> Save profile</button>
          </div>
        </form>
      </div>

      <div className="card card-pad">
        <div className="flex items-center gap-2 mb-5">
          <Building2 size={18} className="text-foreground-subtle" />
          <h3 className="text-[15px] font-medium text-foreground">Dealership info</h3>
        </div>
        <form onSubmit={saveDealership} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="label">Dealership name</label><input className="input" value={dealership.name || ''} onChange={setD('name')} placeholder="DealerDesk Casablanca" /></div>
          <div><label className="label">Phone</label><input className="input" value={dealership.phone || ''} onChange={setD('phone')} placeholder="+212 ..." /></div>
          <div><label className="label">Email</label><input className="input" value={dealership.email || ''} onChange={setD('email')} placeholder="contact@dealership.ma" /></div>
          <div><label className="label">City</label><input className="input" value={dealership.city || ''} onChange={setD('city')} placeholder="Casablanca" /></div>
          <div className="sm:col-span-2"><label className="label">Address</label><input className="input" value={dealership.address || ''} onChange={setD('address')} placeholder="Street, district" /></div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="btn-primary"><Save size={15} /> Save dealership</button>
          </div>
        </form>
      </div>

      <div className="card card-pad">
        <div className="flex items-center gap-2 mb-5">
          <Sun size={18} className="text-foreground-subtle" />
          <h3 className="text-[15px] font-medium text-foreground">Appearance</h3>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setTheme('light')} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition-all duration-150 ${theme==='light' ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-foreground-muted hover:bg-surface-2'}`}>
            <Sun size={16} /> Light
          </button>
          <button onClick={() => setTheme('dark')} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition-all duration-150 ${theme==='dark' ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-surface text-foreground-muted hover:bg-surface-2'}`}>
            <Moon size={16} /> Dark
          </button>
        </div>
        <p className="mt-3 text-[12px] text-foreground-subtle">Theme preference is saved on this device. The default follows your system setting.</p>
      </div>

      <div className="card card-pad">
        <div className="flex items-center gap-2 mb-3">
          <Shield size={18} className="text-foreground-subtle" />
          <h3 className="text-[15px] font-medium text-foreground">Roles & permissions</h3>
        </div>
        <div className="text-[13px] text-foreground-subtle space-y-2">
          <p><span className="font-medium text-foreground-muted">Admin:</span> full access, including user management and deletions.</p>
          <p><span className="font-medium text-foreground-muted">Manager:</span> can create/update/delete most records, but cannot manage users.</p>
          <p><span className="font-medium text-foreground-muted">Sales:</span> can view and create sales/customers/appointments, but cannot delete records.</p>
        </div>
      </div>
    </div>
  );
}
