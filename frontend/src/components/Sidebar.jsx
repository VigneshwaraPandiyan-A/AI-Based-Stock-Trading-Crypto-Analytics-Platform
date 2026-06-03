import React from 'react';
import { 
  LineChart, Wallet, Brain, Radio, Play, ShieldAlert, 
  DollarSign, Globe, Settings, LogOut, PanelLeftClose, PanelLeft, Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ currentPage, setCurrentPage, sidebarOpen, setSidebarOpen }) => {
  const { user, logout } = useAuth();

  const links = [
    { id: 'dashboard', name: 'Trading Desk', icon: LineChart, role: 'free' },
    { id: 'portfolio', name: 'Portfolio Hub', icon: Wallet, role: 'free' },
    { id: 'prediction', name: 'AI Forecasts', icon: Brain, role: 'free' },
    { id: 'signals', name: 'Indicator Engine', icon: Radio, role: 'free' },
    { id: 'bots', name: 'Bot Simulator', icon: Play, role: 'free' },
    { id: 'risk', name: 'Risk exposure', icon: Eye, role: 'free' },
    { id: 'news', name: 'News Sentiment', icon: Globe, role: 'free' },
    { id: 'wallet', name: 'Wallet & Plans', icon: DollarSign, role: 'free' },
    { id: 'admin', name: 'Security Audits', icon: ShieldAlert, role: 'admin' },
  ];

  const filteredLinks = links.filter(link => {
    if (link.role === 'admin') {
      return user?.role === 'admin';
    }
    return true;
  });

  return (
    <aside className={`h-screen bg-darkcard border-r border-darkborder flex flex-col justify-between transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
      
      {/* Top Section */}
      <div>
        {/* Brand Banner */}
        <div className="flex items-center justify-between p-5 border-b border-darkborder">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-gradient-to-tr from-neoncyan to-neonpurple w-8 h-8 rounded-lg flex items-center justify-center font-bold text-darkbg text-lg shadow-lg shadow-neoncyan/20">
              Ω
            </div>
            {sidebarOpen && (
              <span className="font-extrabold text-base bg-gradient-to-r from-neoncyan to-white bg-clip-text text-transparent tracking-tight whitespace-nowrap">
                AI TRADING <span className="text-neoncyan text-xs"></span>
              </span>
            )}
          </div>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-zinc-800 transition-colors"
          >
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="p-4 space-y-2">
          {filteredLinks.map((link) => {
            const Icon = link.icon;
            const isActive = currentPage === link.id;
            return (
              <button
                key={link.id}
                onClick={() => setCurrentPage(link.id)}
                className={`w-full flex items-center gap-4 px-3 py-3 rounded-lg font-medium text-sm transition-all duration-200 ${
                  isActive 
                    ? 'bg-gradient-to-r from-[#00F2FE]/10 to-[#8A2BE2]/10 text-neoncyan border-l-2 border-neoncyan shadow-[0_0_15px_rgba(0,242,254,0.05)]' 
                    : 'text-slate-400 hover:text-white hover:bg-zinc-800/40'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-neoncyan' : 'text-slate-400'} />
                {sidebarOpen && <span className="truncate">{link.name}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Profile & Logout footer */}
      <div className="p-4 border-t border-darkborder">
        {sidebarOpen && (
          <div className="mb-4 bg-zinc-900/60 p-3 rounded-lg border border-darkborder flex items-center justify-between">
            <div className="truncate">
              <p className="text-xs text-slate-400 font-semibold truncate">{user?.email}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 bg-neongreen rounded-full animate-ping"></span>
                <span className="text-[10px] uppercase font-bold text-neongreen tracking-wider">
                  {user?.role} Access
                </span>
              </div>
            </div>
          </div>
        )}
        
        <button
          onClick={logout}
          className={`w-full flex items-center gap-4 px-3 py-3 rounded-lg text-slate-400 hover:text-neonred hover:bg-red-500/10 font-medium text-sm transition-all`}
        >
          <LogOut size={18} />
          {sidebarOpen && <span>Sign Out</span>}
        </button>
      </div>
      
    </aside>
  );
};

export default Sidebar;
