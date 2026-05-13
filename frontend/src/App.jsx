import { Component } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WorkflowBuilder from './pages/WorkflowBuilder';
import AppLayout from './components/AppLayout';
import ExecutionLogs from './pages/ExecutionLogs';
import Team from './pages/Team';
import Billing from './pages/Billing';
import AdminDashboard from './pages/AdminDashboard';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-8 font-sans">
          <div className="max-w-2xl w-full bg-white rounded-[2.5rem] p-12 shadow-2xl">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mb-8">
              <div className="text-3xl">⚠️</div>
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-4">Application Crash</h1>
            <p className="text-slate-500 font-medium mb-8">Something went wrong while rendering this page. Here is the technical detail:</p>
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 font-mono text-sm text-rose-600 overflow-auto max-h-60 mb-8">
              {this.state.error?.toString()}
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black hover:bg-slate-800 transition-all"
            >
              Try Reloading
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ProtectedRoute({ children }) {
  const token = useStore((state) => state.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/app/workflows" replace />} />
          
          <Route path="/app" element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }>
            <Route path="workflows" element={<Dashboard />} />
            <Route path="logs" element={<ExecutionLogs />} />
            <Route path="team" element={<Team />} />
            <Route path="billing" element={<Billing />} />
          </Route>

          <Route path="/builder/:id" element={
            <ProtectedRoute>
              <WorkflowBuilder />
            </ProtectedRoute>
          } />

          <Route path="/admin/*" element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
