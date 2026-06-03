import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Users, TrendingUp, DollarSign, Activity, AlertOctagon, Terminal } from 'lucide-react';

const Admin = () => {
  const { API } = useAuth();
  
  // Dashboard states
  const [metrics, setMetrics] = useState({ totalUsers: 0, premiumUsers: 0, totalTrades: 0, systemVolume: 0 });
  const [users, setUsers] = useState([]);
  const [fraudLogs, setFraudLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/admin/dashboard');
      setMetrics(data.metrics);
      setUsers(data.users);
      
      const logsRes = await API.get('/admin/fraud-logs');
      setFraudLogs(logsRes.data);
    } catch (err) {
      console.error('Failed to load admin workspace logs:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const getSeverityStyle = (severity) => {
    if (severity === 'high') return 'text-neonred bg-rose-950/20 border-rose-800/30 animate-pulse';
    if (severity === 'medium') return 'text-yellow-500 bg-yellow-950/20 border-yellow-800/30';
    return 'text-slate-400 bg-zinc-900 border-darkborder';
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Header Banner */}
      <div className="glass-panel p-6 border-l-4 border-neonred flex items-center justify-between shadow-[0_0_15px_rgba(255,59,48,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldAlert className="text-neonred animate-pulse" />
            <span>Security Compliance & Audit Workspace</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Access locked security controllers, monitor platform velocity anomalies, and audit user account registrations.
          </p>
        </div>
      </div>

      {/* 2. Platform Summary Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 font-mono text-xs">
        
        {/* Total Users */}
        <div className="glass-panel p-5 border-l-4 border-neoncyan flex items-center justify-between font-sans">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Registered Accounts</span>
            <h3 className="text-xl font-black text-white font-mono mt-1">{metrics.totalUsers}</h3>
          </div>
          <div className="p-2.5 bg-zinc-900 border border-darkborder rounded-lg text-neoncyan">
            <Users size={18} />
          </div>
        </div>

        {/* Premium Users */}
        <div className="glass-panel p-5 border-l-4 border-neonpurple flex items-center justify-between font-sans">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Pro Licenses active</span>
            <h3 className="text-xl font-black text-white font-mono mt-1">{metrics.premiumUsers}</h3>
          </div>
          <div className="p-2.5 bg-zinc-900 border border-darkborder rounded-lg text-neonpurple">
            <TrendingUp size={18} />
          </div>
        </div>

        {/* Total trades */}
        <div className="glass-panel p-5 border-l-4 border-neongreen flex items-center justify-between font-sans">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">System Orders Transacted</span>
            <h3 className="text-xl font-black text-white font-mono mt-1">{metrics.totalTrades}</h3>
          </div>
          <div className="p-2.5 bg-zinc-900 border border-darkborder rounded-lg text-neongreen">
            <Activity size={18} />
          </div>
        </div>

        {/* Transacted volume */}
        <div className="glass-panel p-5 border-l-4 border-yellow-500 flex items-center justify-between font-sans">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Net Transacted Volume</span>
            <h3 className="text-xl font-black text-white font-mono mt-1">${metrics.systemVolume.toLocaleString()}</h3>
          </div>
          <div className="p-2.5 bg-zinc-900 border border-darkborder rounded-lg text-yellow-500">
            <DollarSign size={18} />
          </div>
        </div>

      </div>

      {/* 3. Security Audit Logs console timeline & User accounts (Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Fraud Logs table (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 flex flex-col justify-between min-h-[380px]">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4 flex items-center gap-2">
              <AlertOctagon size={16} className="text-neonred animate-pulse" />
              <span>Fraud Detection System Audit Logs</span>
            </h4>

            {loading ? (
              <div className="py-20 text-center text-slate-500 font-mono text-xs">
                <span>Connecting compliance node...</span>
              </div>
            ) : fraudLogs.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-10 text-center font-mono">[No active security alarms flagged]</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {fraudLogs.map((log) => (
                  <div key={log._id} className="p-3.5 bg-zinc-900/60 border border-darkborder rounded-xl flex items-start justify-between gap-4 hover:border-neonred/20 transition-all font-mono">
                    <div className="text-[10px] leading-relaxed">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white font-sans">{log.eventType.replace('_', ' ').toUpperCase()}</span>
                        <span className="text-slate-600 font-mono text-[9px]">•</span>
                        <span className="text-slate-500 font-mono text-[9px]">IP: {log.ipAddress || 'System Agent'}</span>
                        <span className="text-slate-600 font-mono text-[9px]">•</span>
                        <span className="text-slate-500 text-[9px]">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-1 font-sans">{log.details}</p>
                    </div>
                    
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border shrink-0 ${getSeverityStyle(log.severity)}`}>
                      {log.severity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="text-[9px] text-slate-500 font-mono text-center pt-4 border-t border-darkborder mt-4">
            Security daemon evaluates login hashes and execution parameters.
          </div>
        </div>

        {/* Users lists (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4 flex items-center gap-2 font-sans">
            <Terminal size={16} className="text-neoncyan animate-pulse" />
            <span>Accounts Directory</span>
          </h4>

          {loading ? (
            <div className="py-20 text-center text-slate-500 font-mono text-xs">
              <span>Syncing database...</span>
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {users.map(u => (
                <div key={u._id} className="p-3 bg-zinc-900/60 border border-darkborder rounded-xl flex items-center justify-between text-xs transition-all hover:bg-zinc-900 font-mono">
                  <div className="truncate">
                    <span className="font-bold text-white font-sans truncate block max-w-[150px]">{u.username}</span>
                    <span className="text-[10px] text-slate-500 truncate block max-w-[150px]">{u.email}</span>
                  </div>
                  <span className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded border ${
                    u.role === 'admin' 
                      ? 'bg-rose-950/20 text-neonred border-rose-800/30' 
                      : u.role === 'premium' 
                      ? 'bg-purple-950/20 text-neonpurple border-purple-800/30' 
                      : 'bg-zinc-800 text-slate-500 border-darkborder'
                  }`}>
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Admin;
