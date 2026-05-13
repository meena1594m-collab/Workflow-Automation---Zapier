import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import api from '../api';
import { Users, Building, Settings, Activity, ShieldAlert, LogOut } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const logout = useStore(state => state.logout);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      if (err.response && err.response.status === 403) {
        setError("You are not authorized to view the admin panel. Try elevating your role.");
      } else {
        console.error(err);
      }
    }
  };

  const makeMeAdmin = async () => {
    try {
      await api.post('/admin/make-me-admin');
      alert("Success! You are now an Admin. Refreshing...");
      fetchStats();
      setError(null);
    } catch (err) {
      alert("Failed to elevate privileges.");
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-8 text-white font-sans">
        <ShieldAlert size={64} className="text-red-500 mb-6" />
        <h1 className="text-3xl font-bold mb-2">Access Denied</h1>
        <p className="text-gray-400 mb-8">{error}</p>
        <div className="flex gap-4">
          <button onClick={makeMeAdmin} className="bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-lg font-medium transition shadow-lg">
            Make me an Admin
          </button>
          <button onClick={() => navigate('/app/workflows')} className="bg-gray-800 hover:bg-gray-700 px-6 py-3 rounded-lg font-medium transition border border-gray-700">
            Return to App
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
      <nav className="bg-gray-800 border-b border-gray-700 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
          <div className="flex items-center gap-2">
            <ShieldAlert className="text-indigo-500" size={24} />
            <span className="font-bold text-xl text-white tracking-tight">Platform Admin</span>
          </div>
          <div className="flex gap-4">
            <button onClick={() => navigate('/app/workflows')} className="text-gray-400 hover:text-white px-3 py-2 rounded-md transition text-sm font-medium">
              User App
            </button>
            <button onClick={logout} className="text-red-400 hover:text-red-300 flex items-center gap-2 px-3 py-2 rounded-md transition text-sm font-medium">
              <LogOut size={18} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {!stats ? (
          <div className="flex justify-center py-20 text-gray-500">Loading system metrics...</div>
        ) : (
          <>
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-lg">
                  <Users size={28} className="text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-400">Total Users</p>
                  <p className="text-2xl font-bold text-white">{stats.total_users}</p>
                </div>
              </div>

              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-purple-500/10 rounded-lg">
                  <Building size={28} className="text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-400">Organizations</p>
                  <p className="text-2xl font-bold text-white">{stats.total_organizations}</p>
                </div>
              </div>

              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 rounded-lg">
                  <Settings size={28} className="text-indigo-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-400">Active Workflows</p>
                  <p className="text-2xl font-bold text-white">{stats.total_workflows}</p>
                </div>
              </div>

              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-green-500/10 rounded-lg">
                  <Activity size={28} className="text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-400">Total Executions</p>
                  <p className="text-2xl font-bold text-white">{stats.total_executions}</p>
                </div>
              </div>
            </section>

            <section className="bg-gray-800 rounded-xl border border-gray-700 shadow-sm overflow-hidden mt-8">
              <div className="px-6 py-5 border-b border-gray-700">
                <h3 className="text-lg font-medium text-white">Global Execution Feed</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-700">
                  <thead className="bg-gray-900/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Organization</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Workflow</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700 bg-gray-800">
                    {stats.recent_executions.map((exec) => (
                      <tr key={exec.id} className="hover:bg-gray-750 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-300">
                          {exec.organization_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                          {exec.workflow_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${exec.status === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : exec.status === 'failed' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'}`}>
                            {exec.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(exec.executed_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {stats.recent_executions.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-6 py-12 text-center text-gray-500 text-sm">
                          No executions recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
