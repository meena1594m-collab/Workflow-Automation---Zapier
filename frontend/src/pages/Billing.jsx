import { useState, useEffect } from 'react';
import api from '../api';
import { Check, Zap, Shield, Crown, Activity } from 'lucide-react';

const PlanCard = ({ title, price, features, isPro, currentPlan, onUpgrade }) => {
  const isCurrent = currentPlan.toLowerCase() === title.toLowerCase();
  
  return (
    <div className={`relative flex flex-col p-8 bg-white rounded-3xl border-2 transition-all duration-300 ${isPro ? 'border-indigo-600 shadow-2xl shadow-indigo-100 scale-105 z-10' : 'border-slate-100 hover:border-slate-200'}`}>
      {isPro && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
          Most Popular
        </div>
      )}
      
      <div className="mb-8">
        <h3 className="text-xl font-bold text-slate-900 mb-2 font-heading">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-black text-slate-900 tracking-tight">${price}</span>
          <span className="text-slate-400 font-medium">/month</span>
        </div>
      </div>

      <ul className="space-y-4 mb-10 flex-1">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-3 text-sm text-slate-600 font-medium">
            <div className={`p-1 rounded-full ${isPro ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'}`}>
              <Check size={12} strokeWidth={4} />
            </div>
            {feature}
          </li>
        ))}
      </ul>

      <button
        onClick={onUpgrade}
        disabled={isCurrent}
        className={`w-full py-4 rounded-2xl font-bold text-sm transition-all ${
          isCurrent 
            ? 'bg-slate-100 text-slate-400 cursor-default' 
            : isPro 
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200' 
              : 'bg-slate-900 text-white hover:bg-slate-800'
        }`}
      >
        {isCurrent ? 'Current Plan' : `Upgrade to ${title}`}
      </button>
    </div>
  );
};

export default function Billing() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.get('/organizations/me/stats')
      .then(res => setStats(res.data))
      .catch(err => console.error(err))
      .finally(() => setIsLoading(false));
  }, []);

  const handleUpgrade = async () => {
    try {
      const res = await api.post('/subscriptions/create-checkout-session');
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      console.log("Stripe mock upgrade...");
      await api.post('/subscriptions/mock-upgrade');
      alert("✨ Mock upgrade successful! You're now a Pro user.");
      window.location.reload();
    }
  };

  if (isLoading) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-16 pb-20">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-black text-slate-900 font-heading">Choose your plan</h1>
        <p className="text-slate-500 max-w-lg mx-auto">Scale your automation with flexible pricing that grows with your business needs.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <PlanCard 
          title="Free"
          price="0"
          currentPlan={stats?.plan || 'free'}
          features={[
            "Max 2 active workflows",
            "100 executions / month",
            "Basic triggers & actions",
            "Email support"
          ]}
        />
        <PlanCard 
          title="Pro"
          price="29"
          isPro={true}
          currentPlan={stats?.plan || 'free'}
          onUpgrade={handleUpgrade}
          features={[
            "Max 10 active workflows",
            "10,000 executions / month",
            "Scheduled triggers",
            "Advanced logging",
            "Priority support"
          ]}
        />
        <PlanCard 
          title="Enterprise"
          price="199"
          currentPlan={stats?.plan || 'free'}
          features={[
            "Unlimited workflows",
            "Unlimited executions",
            "Dedicated support",
            "SSO & SAML Auth",
            "Custom integrations"
          ]}
        />
      </div>

      {/* Usage section */}
      <section className="bg-slate-900 rounded-[2rem] p-10 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2">
                <div className="flex items-center gap-2 text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">
                    <Activity size={14} /> Current Usage
                </div>
                <h2 className="text-2xl font-bold">You've used {stats?.executions_used} of your {stats?.executions_limit || 'unlimited'} executions.</h2>
                <p className="text-slate-400 text-sm">Usage resets on the 1st of every month.</p>
            </div>
            <div className="flex gap-4">
                <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 min-w-[140px]">
                    <div className="text-3xl font-black">{stats?.workflows_used}</div>
                    <div className="text-xs text-slate-500 font-bold uppercase mt-1">Workflows</div>
                </div>
                <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700/50 min-w-[140px]">
                    <div className="text-3xl font-black">{stats?.executions_used}</div>
                    <div className="text-xs text-slate-500 font-bold uppercase mt-1">Executions</div>
                </div>
            </div>
        </div>
      </section>
    </div>
  );
}
