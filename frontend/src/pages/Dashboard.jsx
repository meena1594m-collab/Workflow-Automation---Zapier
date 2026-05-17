import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Play, Plus, Settings, Activity, CheckCircle, Zap, ArrowRight, Clock, Shield } from 'lucide-react';

export default function Dashboard() {
  const [workflows, setWorkflows] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [wfRes, statsRes] = await Promise.all([
          api.get('/workflows/'),
          api.get('/organizations/me/stats')
        ]);
        setWorkflows(wfRes.data);
        setStats(statsRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCreateWorkflow = async () => {
    try {
      const res = await api.post('/workflows/', { name: `New Workflow ${workflows.length + 1}` });
      if (res.data && res.data.id) {
        navigate(`/builder/${res.data.id}`);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      if (err.response?.status === 403) {
        alert(err.response.data.detail || "Workflow limit reached. Upgrade to Pro.");
      } else if (err.response?.data?.detail) {
        alert(`Failed to create workflow: ${err.response.data.detail}`);
      } else {
        alert("Failed to create workflow.");
      }
    }
  };

 const executeWorkflow = async (id) => {
  try {
    await api.post(`/workflows/${id}/execute`, {
      trigger_data: "manual_test"
    });

    alert("🚀 Execution started!");

  } catch (err) {
    console.error(err);
  }
};


const handleToggle = async (id, currentStatus) => {
  try {
    await api.patch(`/workflows/${id}`, {
      is_active: !currentStatus
    });

    setWorkflows(prev =>
      prev.map(wf =>
        wf.id === id
          ? { ...wf, is_active: !currentStatus }
          : wf
      )
    );

  } catch (err) {
    console.error(err);
    alert("Failed to update workflow status");
  }
};

  const pieData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Success', value: stats.success_count, color: '#10b981' },
      { name: 'Failed', value: stats.failed_count, color: '#ef4444' }
    ].filter(d => d.value > 0);
  }, [stats]);

  const usagePercent = useMemo(() => {
    if (!stats || !stats.executions_limit) return 0;
    return Math.round((stats.executions_used / stats.executions_limit) * 100);
  }, [stats]);

  if (isLoading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  return (
    <div className="w-full text-slate-900 font-sans space-y-10 pb-20">
      {/* Header section */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-heading">Dashboard</h1>
          <p className="text-slate-500 mt-1">Overview of your automated workflows and system performance.</p>
        </div>
        <button 
          onClick={handleCreateWorkflow}
          className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 font-semibold"
        >
          <Plus size={20} /> Create New Workflow
        </button>
      </header>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-500 font-medium text-sm">Monthly Executions</span>
                  <div className="p-2 bg-indigo-50 rounded-lg"><Activity size={18} className="text-indigo-600" /></div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl font-bold">{stats.executions_used}</h2>
                  <span className="text-slate-400 text-sm">/ {stats.executions_limit || 'Unlimited'}</span>
                </div>
              </div>
              <div className="mt-6">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500">{usagePercent}% of limit used</span>
                  <span className="font-semibold text-indigo-600">Plan: {stats.plan.toUpperCase()}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-500 ${usagePercent > 80 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                    style={{ width: `${Math.min(100, usagePercent)}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-500 font-medium text-sm">Active Workflows</span>
                  <div className="p-2 bg-emerald-50 rounded-lg"><Zap size={18} className="text-emerald-600" /></div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl font-bold">{stats.workflows_used}</h2>
                  <span className="text-slate-400 text-sm">/ {stats.workflows_limit || 'Unlimited'}</span>
                </div>
              </div>
              <div className="mt-6">
                 <button onClick={() => navigate('/app/workflows')} className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                     Manage Workflows <ArrowRight size={14} />
                 </button>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-500 font-medium text-sm">Success Rate</span>
                  <div className="p-2 bg-blue-50 rounded-lg"><CheckCircle size={18} className="text-blue-600" /></div>
                </div>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl font-bold">
                    {stats.executions_used > 0 ? Math.round((stats.success_count / stats.executions_used) * 100) : 0}%
                  </h2>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="text-xs">
                  <span className="text-slate-400 block">Success</span>
                  <span className="font-bold text-emerald-600">{stats.success_count}</span>
                </div>
                <div className="text-xs">
                  <span className="text-slate-400 block">Failed</span>
                  <span className="font-bold text-rose-600">{stats.failed_count}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center">
            <h3 className="text-sm font-medium text-slate-500 mb-4 w-full">Performance Mix</h3>
            <div className="w-full h-40 flex items-center justify-center bg-slate-50 rounded-xl">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Chart Disabled</span>
            </div>
            <div className="flex gap-4 mt-6">
               <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div> Success ({stats.success_count})
               </div>
               <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div> Failure ({stats.failed_count})
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Workflows Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold font-heading">Recent Workflows</h2>
          <button onClick={() => navigate('/app/workflows')} className="text-sm font-medium text-indigo-600">View all</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflows.map(wf => (
            <div key={wf.id} className="group bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-indigo-50/50 transition-all duration-300 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50/30 rounded-bl-full -mr-8 -mt-8 transition-all group-hover:bg-indigo-100/40"></div>
              
              <div className="relative">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2 rounded-xl ${wf.is_active ? 'bg-indigo-50' : 'bg-slate-50'}`}>
                    <Zap size={20} className={wf.is_active ? 'text-indigo-600 fill-indigo-600' : 'text-slate-400'} />
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
  <input
    type="checkbox"
    checked={wf.is_active}
    onChange={() => handleToggle(wf.id, wf.is_active)}
    className="sr-only peer"
  />

  <div
    className="w-11 h-6 bg-slate-200 rounded-full peer 
    peer-checked:bg-emerald-500
    after:content-[''] after:absolute after:top-[2px] after:left-[2px]
    after:bg-white after:border after:rounded-full 
    after:h-5 after:w-5 after:transition-all
    peer-checked:after:translate-x-full"
  ></div>
</label>
                </div>
                
                <h3 className="text-lg font-bold mb-1 truncate group-hover:text-indigo-600 transition-colors">{wf.name}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
                  <Clock size={12} /> Created {new Date(wf.created_at).toLocaleDateString()}
                </div>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => navigate(`/builder/${wf.id}`)}
                    className="flex-1 py-2 text-sm font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors border border-slate-100 flex items-center justify-center gap-2"
                  >
                    <Settings size={14} /> Edit
                  </button>
                  <button 
                    onClick={() => executeWorkflow(wf.id)}
                    className="flex-1 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    <Play size={14} /> Run
                  </button>
                </div>
              </div>
            </div>
          ))}
          {workflows.length === 0 && (
            <div className="col-span-full py-16 bg-white rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <Shield size={32} className="text-slate-300" />
              </div>
              <h3 className="font-bold text-slate-900">No workflows yet</h3>
              <p className="text-slate-500 text-sm max-w-xs mt-1">Get started by creating your first automation workflow today.</p>
              <button onClick={handleCreateWorkflow} className="mt-6 text-indigo-600 font-bold hover:underline flex items-center gap-1">
                Create Workflow <Plus size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Recent History Table */}
      {stats && stats.recent_executions.length > 0 && (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold font-heading">Recent Execution History</h3>
            <button onClick={() => navigate('/app/logs')} className="text-xs font-semibold text-indigo-600 uppercase tracking-widest hover:text-indigo-700">See all logs</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-500 text-[10px] uppercase tracking-wider font-bold">
                  <th className="px-6 py-4">Workflow Name</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Executed At</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recent_executions.slice(0, 5).map((exec) => (
                  <tr key={exec.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                          <Activity size={14} />
                        </div>
                        <span className="text-sm font-semibold text-slate-700">{exec.workflow_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        exec.status === 'success' ? 'bg-emerald-50 text-emerald-700' : 
                        exec.status === 'failed' ? 'bg-rose-50 text-rose-700' : 
                        'bg-amber-50 text-amber-700'
                      }`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${
                          exec.status === 'success' ? 'bg-emerald-500' : 
                          exec.status === 'failed' ? 'bg-rose-500' : 
                          'bg-amber-500'
                        }`}></div>
                        {exec.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                      {new Date(exec.executed_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => navigate('/app/logs')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-indigo-600">
                        <ArrowRight size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
