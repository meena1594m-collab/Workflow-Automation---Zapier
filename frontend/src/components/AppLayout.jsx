import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { 
  LayoutDashboard, Activity, Users, CreditCard, LogOut, Zap, 
  ChevronRight, Settings, HelpCircle, Bell, Search, Menu, X, ArrowRight
} from 'lucide-react';
import api from '../api';
import { useState } from 'react';

export default function AppLayout() {
  const logout = useStore(state => state.logout);
  const user = useStore(state => state.user);
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleUpgrade = async () => {
    try {
      const res = await api.post('/subscriptions/create-checkout-session');
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      console.log("Stripe not fully configured, running mock upgrade...");
      try {
        await api.post('/subscriptions/mock-upgrade');
        alert("✨ Mock upgrade successful! You are now on the PRO plan!");
        window.location.reload();
      } catch (mockErr) {
        alert("Upgrade failed.");
      }
    }
  };

  const navItems = [
    { name: 'Dashboard', path: '/app/workflows', icon: LayoutDashboard },
    { name: 'Executions', path: '/app/logs', icon: Activity },
    { name: 'Team', path: '/app/team', icon: Users },
    { name: 'Billing', path: '/app/billing', icon: CreditCard },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-200 flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-50">
        <div className="h-20 flex items-center px-8 border-b border-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
                <Zap size={22} className="text-white fill-current" />
            </div>
            <div className="font-black text-xl text-slate-900 tracking-tighter font-heading italic">AutoFlow</div>
          </div>
        </div>
        
        <div className="p-4 flex-1 flex flex-col justify-between">
            <nav className="space-y-1.5 pt-4">
                <div className="px-4 mb-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Main Menu</div>
                {navItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) => 
                            `flex items-center justify-between px-4 py-3 rounded-2xl transition-all duration-300 group ${
                                isActive 
                                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' 
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <div className="flex items-center gap-3.5">
                                    <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                                    <span className="font-bold text-sm tracking-tight">{item.name}</span>
                                </div>
                                <ChevronRight size={14} className={`transition-transform duration-300 ${isActive ? 'translate-x-0' : '-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'}`} />
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="space-y-6">
                <div className="px-4">
                    <div className="p-5 bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl relative overflow-hidden group cursor-pointer shadow-xl shadow-indigo-100" onClick={handleUpgrade}>
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110"></div>
                        <div className="relative z-10">
                            <div className="text-white/80 text-[10px] font-black uppercase tracking-widest mb-1">Current Plan</div>
                            <div className="text-white font-black text-lg flex items-center gap-2">
                                Free Tier <Zap size={14} className="fill-amber-400 text-amber-400" />
                            </div>
                            <button className="mt-4 w-full py-2.5 bg-white text-indigo-600 rounded-xl font-bold text-xs hover:bg-slate-50 transition-colors shadow-sm">
                                Upgrade Now
                            </button>
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-1">
                    <button 
                        onClick={logout} 
                        className="w-full flex items-center gap-3.5 px-4 py-3 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all font-bold text-sm"
                    >
                        <LogOut size={20} /> Logout Account
                    </button>
                </div>
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 flex items-center justify-between z-40">
            <div className="flex items-center gap-4 flex-1">
                <div className="lg:hidden p-2 text-slate-500" onClick={() => setIsMobileMenuOpen(true)}>
                    <Menu size={24} />
                </div>
                <div className="relative hidden md:block w-full max-w-md">
                    <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Search workflows or logs..." 
                        className="w-full pl-12 pr-4 py-2.5 bg-slate-100/50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                    />
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                <button className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all relative">
                    <Bell size={20} />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                </button>
                <button className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                    <Settings size={20} />
                </button>
                <div className="w-px h-6 bg-slate-200 mx-2"></div>
                <div className="flex items-center gap-3 pl-2 group cursor-pointer">
                    <div className="text-right hidden sm:block">
                        <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors tracking-tight">
                            {user?.email?.split('@')[0] || 'Admin User'}
                        </div>
                        <div className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                            {user?.role?.toUpperCase() || 'ORGANIZATION OWNER'}
                        </div>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-black shadow-sm group-hover:scale-105 transition-transform uppercase">
                        {user?.email?.[0] || 'A'}
                        {user?.email?.[1] || 'U'}
                    </div>
                </div>
            </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto bg-[#f8fafc]">
          <div className="p-8 lg:p-12">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] lg:hidden">
            <div className="w-72 h-full bg-white flex flex-col p-6 animate-in slide-in-from-left duration-300">
                <div className="flex items-center justify-between mb-10">
                    <div className="font-black text-xl text-indigo-600">AutoFlow</div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-slate-400"><X size={24} /></button>
                </div>
                <nav className="flex-1 space-y-2">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.name}
                            to={item.path}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={({ isActive }) => 
                                `flex items-center gap-4 px-4 py-3 rounded-2xl font-bold text-sm ${
                                    isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500'
                                }`
                            }
                        >
                            <item.icon size={20} />
                            {item.name}
                        </NavLink>
                    ))}
                </nav>
                <button onClick={logout} className="mt-auto flex items-center gap-4 px-4 py-3 text-rose-500 font-bold text-sm">
                    <LogOut size={20} /> Logout
                </button>
            </div>
        </div>
      )}
    </div>
  );
}
