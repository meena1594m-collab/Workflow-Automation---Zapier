import { useState } from 'react';
import { useStore } from '../store';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Zap, Mail, Lock, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);
  const setAuth = useStore((state) => state.setAuth);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Changed from URLSearchParams to JSON object with 'email' to match backend schema
      const res = await api.post('/auth/login', { 
        email: email, 
        password: password 
      });
      
      setAuth(res.data.access_token, { email });
      navigate('/app/workflows');
    } catch (err) {
      // Improved error message extraction to handle complex objects/lists from FastAPI
      let errorMsg = "Login failed";
      if (err.response?.data?.detail) {
        if (typeof err.response.data.detail === 'string') {
          errorMsg = err.response.data.detail;
        } else {
          errorMsg = JSON.stringify(err.response.data.detail);
        }
      } else {
        errorMsg = err.message;
      }
      
      alert(`Error: ${errorMsg}\n\nMake sure your backend is running at http://127.0.0.1:8000`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-stretch overflow-hidden font-sans">
      {/* Left Side - Form */}
      <div className="w-full lg:w-[40%] flex flex-col justify-center px-12 md:px-24 py-12 relative z-10 bg-white">
        <div className="mb-12">
            <div className="flex items-center gap-3 mb-10">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
                    <Zap size={22} className="text-white fill-current" />
                </div>
                <span className="font-black text-2xl text-slate-900 tracking-tighter italic font-heading">AutoFlow</span>
            </div>
            <h1 className="text-4xl font-black text-slate-900 mb-4 font-heading tracking-tight">Welcome back</h1>
            <p className="text-slate-500 font-medium">Log in to your workspace to continue automating your business.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Work Email</label>
            <div className="relative group">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none focus:border-indigo-600 focus:bg-white transition-all font-semibold text-slate-700"
                    required
                />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center ml-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Password</label>
                <a href="#" className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Forgot?</a>
            </div>
            <div className="relative group">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent rounded-2xl outline-none focus:border-indigo-600 focus:bg-white transition-all font-semibold text-slate-700"
                    required
                />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-2xl shadow-slate-200 flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            {isLoading ? 'Authenticating...' : 'Enter Dashboard'}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </button>
        </form>

        <div className="mt-12 flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
            <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-500" /> Secure Login
            </div>
            <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500" /> New to AutoFlow?
            </div>
        </div>
      </div>

      {/* Right Side - Branding/Visual */}
      <div className="hidden lg:flex flex-1 bg-slate-900 relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-transparent to-purple-900/40"></div>
        
        {/* Abstract background shapes */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-600/20 rounded-full blur-[100px]"></div>
        
        <div className="relative z-10 max-w-lg text-center space-y-8 p-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-black uppercase tracking-widest">
                <Zap size={14} fill="currentColor" /> Next-Gen Automation
            </div>
            <h2 className="text-5xl font-black text-white font-heading tracking-tight leading-tight">
                Automate your <span className="text-indigo-400">entire business</span> in minutes.
            </h2>
            <p className="text-slate-400 text-lg font-medium leading-relaxed">
                Join 5,000+ teams using AutoFlow to scale their operations with visual workflow building and AI-powered triggers.
            </p>
            
            <div className="grid grid-cols-2 gap-4 pt-8">
                <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] backdrop-blur-sm text-left">
                    <div className="text-2xl font-black text-white">99.9%</div>
                    <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">Uptime SLA</div>
                </div>
                <div className="p-6 bg-white/5 border border-white/10 rounded-[2rem] backdrop-blur-sm text-left">
                    <div className="text-2xl font-black text-white">50M+</div>
                    <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">Tasks Done</div>
                </div>
            </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -bottom-20 -left-20 w-80 h-80 border border-white/5 rounded-full"></div>
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] border border-white/5 rounded-full"></div>
      </div>
    </div>
  );
}
