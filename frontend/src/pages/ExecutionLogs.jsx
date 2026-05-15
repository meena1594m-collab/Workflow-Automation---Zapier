import { useState, useEffect } from 'react';
import { RefreshCw, Filter, CheckCircle, XCircle, Clock, AlertTriangle, ChevronRight, Eye, Play, History, Search } from 'lucide-react';
import api from '../api';
import clsx from 'clsx';

export default function ExecutionLogs() {
  const [logs, setLogs] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterWorkflow, setFilterWorkflow] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.append('status', filterStatus);
      if (filterWorkflow) params.append('workflow_id', filterWorkflow);
      if (searchQuery) params.append('search', searchQuery);
      
      const { data } = await api.get(`/organizations/me/executions?${params.toString()}`);
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchWorkflows = async () => {
    try {
      const { data } = await api.get('/workflows');
      setWorkflows(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [filterStatus, filterWorkflow]);

  const handleRetry = async (log) => {
    try {
      await api.post(`/workflows/${log.workflow_id}/executions/${log.id}/retry`);
      alert("🚀 Retry initiated!");
      fetchLogs();
    } catch (err) {
      console.error(err);
      alert("Failed to retry execution.");
    }
  };

  const StatusIcon = ({ status }) => {
    switch(status) {
      case 'success': return <CheckCircle className="text-emerald-500" size={18} />;
      case 'failed': return <XCircle className="text-rose-500" size={18} />;
      case 'pending': return <Clock className="text-amber-500" size={18} />;
      default: return <AlertTriangle className="text-slate-400" size={18} />;
    }
  };

  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs; // Backend handles filtering now

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 font-heading tracking-tight">Execution History</h1>
          <p className="text-slate-500 mt-1">Real-time monitoring of your workflow triggers and action results.</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="relative group">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
                <input 
                    type="text"
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 pr-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium w-64 focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
                />
            </div>
            <button 
                onClick={fetchLogs} 
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            >
                <RefreshCw size={18} className={isLoading ? "animate-spin text-indigo-600" : ""} />
                Sync Logs
            </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 text-slate-400 mr-2">
            <Filter size={18} />
            <span className="text-[10px] font-black uppercase tracking-widest">Filter by</span>
        </div>
        
        <div className="relative">
            <select 
                className="appearance-none bg-slate-50 border-none text-slate-700 text-xs font-bold rounded-xl px-5 py-2.5 pr-10 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer hover:bg-slate-100 transition-all"
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
            >
                <option value="">Status: All</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
                <option value="pending">Pending</option>
            </select>
            <ChevronRight size={14} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 pointer-events-none" />
        </div>

        <div className="relative">
            <select 
                className="appearance-none bg-slate-50 border-none text-slate-700 text-xs font-bold rounded-xl px-5 py-2.5 pr-10 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer hover:bg-slate-100 transition-all"
                value={filterWorkflow}
                onChange={e => setFilterWorkflow(e.target.value)}
            >
                <option value="">Workflow: All</option>
                {workflows.map(wf => (
                    <option key={wf.id} value={wf.id}>{wf.name}</option>
                ))}
            </select>
            <ChevronRight size={14} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-slate-400 pointer-events-none" />
        </div>

        <button 
            onClick={() => setFilterStatus(filterStatus === 'failed' ? '' : 'failed')}
            className={clsx(
                "px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2",
                filterStatus === 'failed' ? "bg-rose-500 text-white shadow-rose-100" : "bg-white text-rose-600 border border-rose-100 hover:bg-rose-50"
            )}
        >
            <XCircle size={14} />
            Failure Queue {filterStatus === 'failed' && "Active"}
        </button>

        <div className="ml-auto text-[10px] font-bold text-slate-400 flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full">
            <History size={12} /> {filteredLogs.length} entries found
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 text-slate-500 text-[10px] uppercase tracking-wider font-black">
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5">Workflow</th>
                <th className="px-8 py-5">Timestamp</th>
                <th className="px-8 py-5">Retries</th>
                <th className="px-8 py-5">Payload Snippet</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && logs.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-20"><div className="animate-pulse flex flex-col items-center gap-2"><History size={40} className="text-slate-200" /><span className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Loading Logs...</span></div></td></tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-32">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Search size={32} className="text-slate-200" />
                      </div>
                      <p className="text-slate-500 font-bold">No executions found matching search or filters.</p>
                      <button onClick={() => { setFilterStatus(''); setFilterWorkflow(''); setSearchQuery(''); }} className="text-indigo-600 text-xs font-bold mt-2 hover:underline uppercase tracking-widest">Clear all filters</button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-8 py-6 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <StatusIcon status={log.status} />
                        <span className={`text-[10px] font-black uppercase tracking-widest ${
                          log.status === 'success' ? 'text-emerald-600' : 
                          log.status === 'failed' ? 'text-rose-600' : 
                          'text-amber-600'
                        }`}>
                          {log.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                        <div className="font-bold text-slate-800 text-sm">{log.workflow_name}</div>
                        <div className="text-[10px] text-slate-400 font-medium truncate max-w-[120px]">{log.workflow_id}</div>
                    </td>
                    <td className="px-8 py-6">
                        <div className="text-sm font-semibold text-slate-600">{new Date(log.executed_at).toLocaleDateString()}</div>
                        <div className="text-[10px] text-slate-400 font-bold">{new Date(log.executed_at).toLocaleTimeString()}</div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-black ${log.retries > 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-400'}`}>
                        {log.retries} RETRIES
                      </span>
                    </td>
                    <td className="px-8 py-6 max-w-[200px]">
                      <div className="text-[10px] font-mono bg-slate-50 text-slate-500 p-2 rounded-lg truncate border border-slate-100">
                        {log.response && Object.keys(log.response).length > 0 ? JSON.stringify(log.response) : (log.payload ? JSON.stringify(log.payload) : 'null')}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                            <button 
                                onClick={() => setSelectedLog(log)}
                                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                title="View Raw Data"
                            >
                                <Eye size={18} />
                            </button>
                            {log.status === 'failed' && (
                                <button 
                                    onClick={() => handleRetry(log)}
                                    className="p-2 text-rose-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                    title="Retry Flow"
                                >
                                    <Play size={18} />
                                </button>
                            )}
                        </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raw Data Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[60] flex items-center justify-center p-6">
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-3xl flex flex-col max-h-[80vh] overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 font-heading">Execution Details</h2>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">ID: {selectedLog.id}</p>
                    </div>
                    <button onClick={() => setSelectedLog(null)} className="p-3 bg-slate-50 text-slate-400 hover:text-slate-900 rounded-2xl transition-all">
                        <XCircle size={24} />
                    </button>
                </div>
                <div className="p-8 overflow-y-auto bg-slate-50 flex-1">
                    <div className="grid grid-cols-2 gap-8 mb-8">
                        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</div>
                            <div className={`font-bold uppercase tracking-widest ${selectedLog.status === 'success' ? 'text-emerald-600' : 'text-rose-600'}`}>{selectedLog.status}</div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Workflow</div>
                            <div className="font-bold text-slate-900">{selectedLog.workflow_name}</div>
                        </div>
                    </div>
                    <div className="space-y-6">
                        <div>
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">Trigger Payload</div>
                            <pre className="bg-slate-900 text-indigo-400 p-6 rounded-3xl overflow-auto text-xs font-mono shadow-2xl leading-relaxed">
                                {JSON.stringify(selectedLog.payload, null, 2)}
                            </pre>
                        </div>
                        <div>
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">Execution Response</div>
                            <pre className="bg-slate-100 text-slate-700 p-6 rounded-3xl overflow-auto text-xs font-mono border border-slate-200 leading-relaxed">
                                {JSON.stringify(selectedLog.response, null, 2)}
                            </pre>
                        </div>
                    </div>
                </div>
                <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                    <button 
                        onClick={() => setSelectedLog(null)}
                        className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg"
                    >
                        Close Inspector
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
