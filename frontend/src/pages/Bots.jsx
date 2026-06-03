import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Play, Square, Cpu, RefreshCw, Terminal, Info, DollarSign } from 'lucide-react';

const TRACKED_ASSETS = ['BTC', 'ETH', 'SOL', 'NVDA', 'TSLA', 'AAPL'];

const Bots = () => {
  const { API } = useAuth();
  
  // Bot Form States
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [selectedStrategy, setSelectedStrategy] = useState('RSI_MOMENTUM');
  const [botQuantity, setBotQuantity] = useState(0.1);
  const [rsiLow, setRsiLow] = useState(30);
  const [rsiHigh, setRsiHigh] = useState(70);

  // Active Bot status
  const [botActive, setBotActive] = useState(false);
  const [botLogs, setBotLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const terminalEndRef = useRef(null);

  // 1. Fetch current active bot parameters and logs on mount
  const checkBotStatus = async () => {
    try {
      const { data } = await API.get('/bots');
      setBotActive(data.active);
      setBotLogs(data.logs || []);
    } catch (err) {
      console.error('Failed to connect to active bot daemon:', err.message);
    }
  };

  useEffect(() => {
    checkBotStatus();
  }, []);

  // 2. Poll bot log history every 3 seconds if active to stream the console terminal
  useEffect(() => {
    let interval = null;
    if (botActive) {
      interval = setInterval(async () => {
        try {
          const { data } = await API.get('/bots');
          setBotLogs(data.logs || []);
        } catch (err) {
          console.error(err);
        }
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [botActive]);

  // Auto-scroll terminal console
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [botLogs]);

  // 3. Toggle start / stop triggers
  const handleToggleBot = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const { data } = await API.post('/bots/toggle', {
        symbol: selectedAsset,
        strategy: selectedStrategy,
        quantity: parseFloat(botQuantity),
        rsiLow: parseFloat(rsiLow),
        rsiHigh: parseFloat(rsiHigh),
        active: !botActive
      });

      setBotActive(data.bot.active);
      setBotLogs(data.bot.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Header Frame */}
      <div className="glass-panel p-6 border-l-4 border-neoncyan flex items-center justify-between shadow-[0_0_15px_rgba(0,242,254,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Cpu className="text-neoncyan animate-pulse" />
            <span>Automated Strategy Bot Station</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Deploy simulated trading bots running algorithmic rules directly on closed 1-minute candlesticks.
          </p>
        </div>
        <div className="flex gap-2">
          {botActive ? (
            <span className="flex items-center gap-1.5 bg-emerald-950/20 border border-emerald-800/30 text-neongreen px-3 py-1.5 rounded-xl text-xs font-bold font-mono">
              <span className="w-2 h-2 bg-neongreen rounded-full animate-ping"></span>
              <span>BOT RUNNING DEPLOYED</span>
            </span>
          ) : (
            <span className="bg-zinc-900 border border-darkborder text-slate-500 px-3 py-1.5 rounded-xl text-xs font-bold font-mono">
              OFFLINE IDLE
            </span>
          )}
        </div>
      </div>

      {/* 2. Controls & Terminal Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Parameters Form (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
            Bot Configuration Parameters
          </h4>

          <form onSubmit={handleToggleBot} className="space-y-4">
            
            {/* Symbol */}
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Select Target Asset</label>
              <select
                disabled={botActive}
                value={selectedAsset}
                onChange={(e) => setSelectedAsset(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2.5 outline-none mt-1"
              >
                {TRACKED_ASSETS.map(sym => (
                  <option key={sym} value={sym}>{sym}</option>
                ))}
              </select>
            </div>

            {/* Strategy */}
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Algorithmic Engine</label>
              <select
                disabled={botActive}
                value={selectedStrategy}
                onChange={(e) => setSelectedStrategy(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2.5 outline-none mt-1"
              >
                <option value="RSI_MOMENTUM">RSI Momentum (Buy low / Sell high)</option>
                <option value="EMA_CROSSOVER">EMA Crossover (EMA20 vs SMA50 triggers)</option>
                <option value="SCALPER_GRID">Grid Scalper (Micro swing offsets)</option>
              </select>
            </div>

            {/* Sizing Quantity */}
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Order Position Sizing</label>
              <input
                type="number"
                step="any"
                disabled={botActive}
                value={botQuantity}
                onChange={(e) => setBotQuantity(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2.5 outline-none font-mono mt-1"
              />
            </div>

            {/* Specific RSI params */}
            {selectedStrategy === 'RSI_MOMENTUM' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">RSI Buy Border</label>
                  <input
                    type="number"
                    disabled={botActive}
                    value={rsiLow}
                    onChange={(e) => setRsiLow(e.target.value)}
                    className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">RSI Sell Border</label>
                  <input
                    type="number"
                    disabled={botActive}
                    value={rsiHigh}
                    onChange={(e) => setRsiHigh(e.target.value)}
                    className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                  />
                </div>
              </div>
            )}

            {/* Action Toggles */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-3 py-3 rounded-lg font-bold text-xs transition-transform hover:scale-[1.02] mt-6 ${
                botActive
                  ? 'bg-neonred text-white shadow-lg shadow-neonred/15'
                  : 'bg-neoncyan text-darkbg shadow-lg shadow-neoncyan/15'
              }`}
            >
              {loading ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : botActive ? (
                <>
                  <Square size={14} fill="white" />
                  <span>TERMINATE BOT DEPLOYMENT</span>
                </>
              ) : (
                <>
                  <Play size={14} fill="currentColor" />
                  <span>SPAWN AUTOMATED BOT</span>
                </>
              )}
            </button>

          </form>
        </div>

        {/* Live Terminal console panel (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 flex flex-col justify-between min-h-[380px]">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4 flex items-center gap-2 font-sans">
              <Terminal size={16} className="text-neoncyan animate-pulse" />
              <span>Quantitative Bot Execution Terminal</span>
            </h4>

            {/* Terminal Window */}
            <div className="bg-black/95 text-[#00C076] p-4 rounded-xl border border-darkborder font-mono text-[10px] space-y-2 h-72 overflow-y-auto shadow-inner">
              {botLogs.length === 0 ? (
                <div className="text-center py-24 text-slate-700">
                  <span>[Daemon offline] Launch a bot from configuration deck to start execution feeds.</span>
                </div>
              ) : (
                botLogs.map((log, i) => (
                  <div key={i} className="leading-tight">
                    {log.includes('SYSTEM:') ? (
                      <span className="text-[#00F2FE]">{log}</span>
                    ) : log.includes('ERROR:') || log.includes('REJECTED') ? (
                      <span className="text-neonred">{log}</span>
                    ) : log.includes('SUCCESS:') || log.includes('ORDER:') ? (
                      <span className="text-white font-bold">{log}</span>
                    ) : (
                      <span>{log}</span>
                    )}
                  </div>
                ))
              )}
              <div ref={terminalEndRef}></div>
            </div>
          </div>

          <div className="bg-zinc-900/40 border border-darkborder p-4 rounded-xl mt-4 flex gap-3 items-start">
            <Info size={18} className="text-neoncyan shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-500 leading-normal font-sans font-light">
              <span className="font-bold text-white block mb-0.5">Automated Execution parameters:</span>
              Once spawned, the bot acts asynchronously as a backend task. It queries live ticks from the simulator and evaluates rules. All transactions are logged instantly in your paper wallet portfolio.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Bots;
