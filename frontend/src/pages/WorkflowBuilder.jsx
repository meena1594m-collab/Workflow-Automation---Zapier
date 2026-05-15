import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  ReactFlowProvider,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { 
  ArrowLeft, ArrowRight, Save, Play, Zap, Box, Copy, Trash2, Plus, 
  Mail, Globe, FileText, MousePointer2, Settings, RefreshCw, X, Check,
  ChevronRight, AlertCircle, ExternalLink, Key
} from 'lucide-react';
import { useStore } from '../store';
import api from '../api';
import clsx from 'clsx';

const TriggerNode = ({ data, id, selected }) => (
  <div className={clsx(
    "bg-white border-2 rounded-2xl shadow-2xl w-80 overflow-hidden transition-all group",
    selected ? "border-indigo-600 ring-4 ring-indigo-100" : "border-indigo-400 hover:shadow-indigo-100"
  )}>
    <div className="bg-indigo-600 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Zap size={18} className="text-white fill-current" />
        <span className="text-white font-bold text-[10px] uppercase tracking-widest">Workflow Trigger</span>
      </div>
      {selected && <div className="bg-white/20 px-2 py-0.5 rounded text-[8px] font-bold text-white uppercase tracking-tighter">Selected</div>}
    </div>
    <div className="p-5 space-y-4 bg-indigo-50/20">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
          <Globe size={20} />
        </div>
        <div>
          <div className="text-sm font-bold text-indigo-900">{data.label || 'Incoming Webhook'}</div>
          <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Webtrigger v1.0</div>
        </div>
      </div>
      {data.webhookUrl && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-indigo-900/40 uppercase tracking-wider block">Webhook Endpoint</label>
            <button 
                onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(data.webhookUrl); alert("Copied!"); }} 
                className="text-indigo-400 hover:text-indigo-600 transition-colors"
            >
              <Copy size={12} />
            </button>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-indigo-100 shadow-sm truncate">
            <span className="text-[10px] text-indigo-700 font-mono">{data.webhookUrl}</span>
          </div>
        </div>
      )}
    </div>
    <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-indigo-600 border-4 border-white shadow-md !-bottom-1.5" />
  </div>
);

const ActionNode = ({ data, id, selected }) => {
  const getIcon = () => {
    switch(data.actionType) {
      case 'email': return <Mail size={20} />;
      case 'webhook': return <ArrowRight size={20} />;
      default: return <FileText size={20} />;
    }
  };

  const getColors = () => {
    switch(data.actionType) {
      case 'email': return "border-emerald-400 group-hover:shadow-emerald-50 bg-emerald-500";
      case 'webhook': return "border-blue-400 group-hover:shadow-blue-50 bg-blue-500";
      default: return "border-slate-400 group-hover:shadow-slate-50 bg-slate-700";
    }
  };

  return (
    <div className={clsx(
      "bg-white border-2 rounded-2xl shadow-xl w-80 overflow-hidden transition-all group",
      selected ? "border-indigo-600 ring-4 ring-indigo-100" : "border-slate-200"
    )}>
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-slate-300 border-4 border-white shadow-md !-top-1.5" />
      <div className={clsx("px-4 py-3 flex items-center justify-between transition-colors", selected ? "bg-indigo-600" : "bg-slate-50 group-hover:bg-slate-100")}>
        <div className="flex items-center gap-2">
          <Box size={18} className={clsx(selected ? "text-white" : "text-slate-400")} />
          <span className={clsx("font-bold text-[10px] uppercase tracking-widest", selected ? "text-white" : "text-slate-500")}>
            {data.actionType || 'Action Step'}
          </span>
        </div>
      </div>
      <div className="p-5 flex items-center gap-4">
        <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg", getColors().split(' ').pop())}>
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-slate-800 truncate">{data.label || 'Action Step'}</div>
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ready to execute</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-slate-300 border-4 border-white shadow-md !-bottom-1.5" />
    </div>
  );
};

const nodeTypes = {
  triggerNode: TriggerNode,
  actionNode: ActionNode,
};

const Sidebar = () => {
  const onDragStart = (event, nodeType, label, actionType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.setData('application/label', label);
    event.dataTransfer.setData('application/actionType', actionType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <aside className="w-80 bg-white border-l border-slate-200 p-8 flex flex-col gap-8 shadow-2xl z-20 overflow-y-auto">
      <div>
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Triggers</h3>
        <div className="space-y-4">
          <div 
            className="p-5 bg-indigo-50/30 border-2 border-indigo-100 rounded-3xl cursor-grab hover:shadow-xl hover:shadow-indigo-50 hover:bg-white hover:border-indigo-400 transition-all flex items-center gap-4 group"
            onDragStart={(event) => onDragStart(event, 'triggerNode', 'Incoming Webhook', 'webhook')}
            draggable
          >
            <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-lg shadow-indigo-100 group-hover:scale-110 transition-transform"><Globe size={20} /></div>
            <div>
              <div className="text-sm font-black text-indigo-950">Webhook</div>
              <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">External API</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Actions</h3>
        <div className="space-y-4">
          <div 
            className="p-5 bg-emerald-50/30 border-2 border-emerald-100 rounded-3xl cursor-grab hover:shadow-xl hover:shadow-emerald-50 hover:bg-white hover:border-emerald-400 transition-all flex items-center gap-4 group"
            onDragStart={(event) => onDragStart(event, 'actionNode', 'Send Email Notification', 'email')}
            draggable
          >
            <div className="bg-emerald-500 p-3 rounded-2xl text-white shadow-lg shadow-emerald-100 group-hover:scale-110 transition-transform"><Mail size={20} /></div>
            <div>
              <div className="text-sm font-black text-emerald-950">Email</div>
              <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">SMTP Notification</div>
            </div>
          </div>

          <div 
            className="p-5 bg-blue-50/30 border-2 border-blue-100 rounded-3xl cursor-grab hover:shadow-xl hover:shadow-blue-50 hover:bg-white hover:border-blue-400 transition-all flex items-center gap-4 group"
            onDragStart={(event) => onDragStart(event, 'actionNode', 'HTTP Request', 'webhook')}
            draggable
          >
            <div className="bg-blue-500 p-3 rounded-2xl text-white shadow-lg shadow-blue-100 group-hover:scale-110 transition-transform"><ArrowRight size={20} /></div>
            <div>
              <div className="text-sm font-black text-blue-950">HTTP Post</div>
              <div className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Outgoing Webhook</div>
            </div>
          </div>

          <div 
            className="p-5 bg-slate-50/30 border-2 border-slate-100 rounded-3xl cursor-grab hover:shadow-xl hover:shadow-slate-100 hover:bg-white hover:border-slate-600 transition-all flex items-center gap-4 group"
            onDragStart={(event) => onDragStart(event, 'actionNode', 'Internal Log', 'log')}
            draggable
          >
            <div className="bg-slate-700 p-3 rounded-2xl text-white shadow-lg shadow-slate-100 group-hover:scale-110 transition-transform"><FileText size={20} /></div>
            <div>
              <div className="text-sm font-black text-slate-950">Log Event</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">System Output</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-8 border-t border-slate-100">
        <div className="bg-amber-50 p-5 rounded-3xl border-2 border-amber-100 flex items-start gap-4">
            <MousePointer2 size={18} className="text-amber-600 mt-1" />
            <p className="text-[11px] text-amber-900 leading-relaxed font-bold">Drag and drop items onto the canvas. Click a node to configure its properties.</p>
        </div>
      </div>
    </aside>
  );
};

function NodeProperties({ node, onUpdate, onDelete, onRotateSecret }) {
    if (!node) return (
        <div className="w-80 bg-white border-l border-slate-200 p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center mb-4 border border-slate-100">
                <Settings size={32} className="text-slate-200" />
            </div>
            <p className="text-xs font-black text-slate-300 uppercase tracking-widest">Select a node to edit</p>
        </div>
    );

    const isTrigger = node.type === 'triggerNode';

    return (
        <div className="w-80 bg-white border-l border-slate-200 p-8 flex flex-col gap-8 shadow-2xl z-20 overflow-y-auto animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                    <Settings size={16} className="text-indigo-600" />
                    Configuration
                </h3>
                <button onClick={() => onDelete(node.id)} className="p-2 text-rose-400 hover:bg-rose-50 rounded-xl transition-all">
                    <Trash2 size={18} />
                </button>
            </div>

            <div className="space-y-6">
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Step Name</label>
                    <input 
                        type="text" 
                        value={node.data.label || ''} 
                        onChange={(e) => onUpdate(node.id, { label: e.target.value })}
                        className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white transition-all"
                    />
                </div>

                {isTrigger && (
                    <div className="space-y-6">
                        <div className="p-5 bg-indigo-50 rounded-3xl border-2 border-indigo-100">
                            <div className="flex items-center gap-2 mb-4">
                                <Key size={16} className="text-indigo-600" />
                                <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Security</span>
                            </div>
                            <p className="text-[10px] text-indigo-700 leading-relaxed font-bold mb-4">Incoming webhooks are secured by a unique secret in the URL.</p>
                            <button 
                                onClick={onRotateSecret}
                                className="w-full flex items-center justify-center gap-2 py-2.5 bg-white border-2 border-indigo-200 rounded-xl text-[10px] font-black text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all"
                            >
                                <RefreshCw size={12} />
                                Rotate Webhook Secret
                            </button>
                        </div>
                    </div>
                )}

                {node.data.actionType === 'email' && (
                    <div className="space-y-6">
                         <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Recipient Email</label>
                            <input 
                                type="email" 
                                value={node.data.email || ''} 
                                onChange={(e) => onUpdate(node.id, { email: e.target.value })}
                                placeholder="hello@example.com"
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Email Subject</label>
                            <input 
                                type="text" 
                                value={node.data.subject || ''} 
                                onChange={(e) => onUpdate(node.id, { subject: e.target.value })}
                                placeholder="Workflow Alert!"
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-all"
                            />
                        </div>
                    </div>
                )}

                {node.data.actionType === 'webhook' && !isTrigger && (
                    <div className="space-y-6">
                         <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Destination URL</label>
                            <input 
                                type="url" 
                                value={node.data.url || ''} 
                                onChange={(e) => onUpdate(node.id, { url: e.target.value })}
                                placeholder="https://api.myapp.com/hooks"
                                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-all"
                            />
                        </div>
                    </div>
                )}
            </div>

            <div className="mt-auto">
                <div className="p-5 bg-slate-50 rounded-3xl border-2 border-slate-100">
                    <div className="flex items-center gap-2 mb-2 text-slate-400">
                        <AlertCircle size={14} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Metadata</span>
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 break-all leading-relaxed">
                        UUID: {node.id}<br/>
                        Type: {node.type}<br/>
                        PosX: {Math.round(node.position.x)}<br/>
                        PosY: {Math.round(node.position.y)}
                    </div>
                </div>
            </div>
        </div>
    );
}

function FlowInner() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { screenToFlowPosition } = useReactFlow();

  const selectedNode = useMemo(() => nodes.find(n => n.id === selectedNodeId), [nodes, selectedNodeId]);

  useEffect(() => {
    fetchWorkflow();
  }, [id]);

  const fetchWorkflow = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get(`/workflows/${id}/graph`);
      setNodes(data.nodes || []);
      setEdges(data.edges || []);
    } catch (err) {
      console.error("Failed to fetch workflow:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateNodeData = useCallback((nodeId, newData) => {
    setNodes((nds) => nds.map((node) => {
      if (node.id === nodeId) {
        return { ...node, data: { ...node.data, ...newData } };
      }
      return node;
    }));
  }, [setNodes]);

  const deleteNode = useCallback((nodeId) => {
    setNodes((nds) => nds.filter((node) => node.id !== nodeId));
    setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  }, [setNodes, setEdges, selectedNodeId]);

  const onConnect = useCallback((params) => setEdges((eds) => addEdge({ 
    ...params, 
    animated: true, 
    style: { strokeWidth: 4, stroke: '#6366f1' },
    type: 'default'
  }, eds)), [setEdges]);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback((event) => {
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow');
    const label = event.dataTransfer.getData('application/label');
    const actionType = event.dataTransfer.getData('application/actionType');

    if (!type) return;

    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const newNode = {
      id: `${type}_${Date.now()}`,
      type,
      position,
      data: { label, actionType },
    };

    setNodes((nds) => nds.concat(newNode));
  }, [screenToFlowPosition, setNodes]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        nodes: nodes.map(n => ({ 
            id: n.id, 
            type: n.type, 
            data: n.data,
            position: n.position
        })),
        edges: edges.map(e => ({ 
            id: e.id, 
            source: e.source, 
            target: e.target 
        }))
      };
      await api.put(`/workflows/${id}/graph`, payload);
      alert("✨ Workflow Graph saved successfully!");
    } catch (err) {
      alert("Failed to save workflow.");
    } finally {
      setIsSaving(false);
    }
  };

const handleRun = async () => {
  try {

    await api.post(`/workflows/${id}/execute`, {
      trigger_data: "manual_builder_run"
    });

    alert("🚀 Manual execution started!");

  } catch (err) {

    const msg = err.response?.data?.detail || "Failed to start workflow execution.";
    alert(`❌ ${msg}`);
  }
};

  const rotateSecret = async () => {
    if (!window.confirm("This will break existing webhook integrations using the old URL. Continue?")) return;
    try {
        const { data } = await api.post(`/workflows/${id}/rotate-secret`);
        alert("Secret rotated! Save the workflow to update the URL.");
        // Refresh nodes to show new URL
        fetchWorkflow();
    } catch (err) {
        alert("Failed to rotate secret.");
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
            <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-600 animate-pulse" size={24} />
          </div>
          <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.3em] animate-pulse">Initializing Canvas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      <div className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-10 shadow-sm z-30">
        <div className="flex items-center gap-8">
          <button onClick={() => navigate('/app/workflows')} className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-3.5 rounded-2xl transition-all">
            <ArrowLeft size={24} />
          </button>
          <div className="h-10 w-px bg-slate-100"></div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 font-heading tracking-tight">Workflow Builder</h1>
            <div className="flex items-center gap-2 mt-0.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-200"></div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Design Environment</p>
            </div>
          </div>
        </div>
        <div className="flex gap-4 items-center">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className={clsx(
                "flex items-center gap-3 px-8 py-3 text-sm font-black text-white rounded-2xl transition-all shadow-xl active:scale-95",
                isSaving ? "bg-slate-300" : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 hover:-translate-y-0.5"
            )}
          >
            {isSaving ? <RefreshCw size={18} className="animate-spin" /> : <Save size={18} />}
            {isSaving ? 'Synchronizing...' : 'Save Changes'}
          </button>
          <button 
            onClick={handleRun}
            className="flex items-center gap-3 px-8 py-3 text-sm font-black bg-white text-emerald-600 border-2 border-emerald-100 rounded-2xl hover:bg-emerald-50 hover:border-emerald-500 transition-all shadow-lg active:scale-95"
          >
            <Play size={18} className="fill-emerald-600" /> Test Run
          </button>
        </div>
      </div>
      
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <div className="flex-1 relative bg-[#fcfdfe]" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            nodeTypes={nodeTypes}
            fitView
            className="workflow-canvas"
            snapToGrid
            snapGrid={[12, 12]}
          >
            <Controls className="!bg-white !border-slate-200 !shadow-2xl !rounded-2xl !p-1 !bottom-10 !left-10" />
            <MiniMap 
                className="!bg-white !border-slate-200 !shadow-2xl !rounded-3xl !overflow-hidden !m-10" 
                maskColor="rgba(241, 245, 249, 0.4)" 
                nodeStrokeColor={(n) => n.type === 'triggerNode' ? '#6366f1' : '#cbd5e1'}
                nodeColor={(n) => n.type === 'triggerNode' ? '#eef2ff' : '#f8fafc'}
            />
            <Background variant="dots" gap={24} size={1} color="#e2e8f0" />
          </ReactFlow>
        </div>
        <NodeProperties 
            node={selectedNode} 
            onUpdate={updateNodeData} 
            onDelete={deleteNode} 
            onRotateSecret={rotateSecret}
        />
      </div>
    </div>
  );
}

export default function WorkflowBuilder() {
    return (
        <ReactFlowProvider>
            <FlowInner />
        </ReactFlowProvider>
    );
}
