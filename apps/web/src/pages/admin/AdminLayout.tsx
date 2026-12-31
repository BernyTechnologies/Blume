import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Flower2,
  CreditCard,
  Bot,
  Settings,
  LogOut,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/funerarias', label: 'Funerarias', icon: Building2 },
  { to: '/admin/difuntos', label: 'Difuntos y QR', icon: Users },
  { to: '/admin/coronas', label: 'Coronas y Precios', icon: Flower2 },
  { to: '/admin/donaciones', label: 'Donaciones y Pagos', icon: CreditCard },
  { to: '/admin/bot', label: 'Bot WhatsApp', icon: Bot },
  { to: '/admin/config', label: 'Configuración', icon: Settings },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        navigate('/admin/login', { replace: true });
      } else {
        setUserEmail(data.session.user.email || '');
      }
      setChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate('/admin/login', { replace: true });
    });

    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login');
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blume-claro">
        <Loader2 className="h-8 w-8 animate-spin text-blume-oscuro" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blume-claro/60 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-blume-oscuro text-white flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <p className="font-bold text-lg tracking-tight">🕊️ Blume Admin</p>
              <p className="text-xs text-blume-oro truncate max-w-[180px]">{userEmail}</p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-blume-acento text-white shadow' : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-white/75 hover:bg-white/10"
          >
            <ExternalLink className="h-4 w-4" /> Ver sitio público
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-red-200 hover:bg-red-500/20"
          >
            <LogOut className="h-4 w-4" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-5 sm:p-8 overflow-x-auto">
        <Outlet />
      </main>
    </div>
  );
}
