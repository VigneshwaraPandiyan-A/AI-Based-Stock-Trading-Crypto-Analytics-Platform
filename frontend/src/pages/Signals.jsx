import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { Radio, AlertTriangle, ShieldCheck, Flame, ChevronRight, Activity } from 'lucide-react';

const TRACKED_ASSETS = ['BTC', 'ETH', 'SOL', 'NVDA', 'TSLA', 'AAPL'];

const Signals = () => {
  const { API } = useAuth();
  const [indicatorLogs, setIndicatorLogs] = useState({});
  const [recentCrossovers, setRecentCrossovers] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch historical base signals on load
  const fetchBaselineSignals = async () => {
    try {
      const records = {};
      for (const sym of TRACKED_ASSETS) {
        // Query recent candle feed which calculates current indicators in REST payload
        const { data } = await API.get(`/ai/candles/${sym}?limit=5`);
        const lastBar = data.timeline[data.timeline.length - 1];
        
        records[sym] = {
          price: lastBar.close,
          indicators: lastBar.indicators,
          patterns: data.detectedPatterns,
          signal: lastBar.indicators.rsi < 30 ? 'BUY' : lastBar.indicators.rsi > 70 ? 'SELL' : 'HOLD'
        };
      }
      setIndicatorLogs(records);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load baseline indicator signals:', err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBaselineSignals();
  }, []);

  // 2. Connect live WebSocket Socket.IO feeds
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('candle-closed', (event) => {
      setIndicatorLogs(prev => ({
        ...prev,
        [event.symbol]: {
          price: event.candle.close,
          indicators: event.indicators,
          patterns: event.patterns,
          signal: event.signal.type
        }
      }));

      // If a strategy trigger is detected, append it to the crossovers alerts feed
      if (event.signal.type !== 'HOLD') {
        const desc = event.signal.type === 'BUY'
          ? `Overbought boundary crossover detected on ${event.symbol}: RSI reached ${event.indicators.rsi.toFixed(1)}.`
          : `Oversold boundary crossover detected on ${event.symbol}: RSI reached ${event.indicators.rsi.toFixed(1)}.`;
          
        setRecentCrossovers(prev => [
          {
            _id: Math.random().toString(),
            symbol: event.symbol,
            type: event.signal.type,
            desc,
            timestamp: new Date()
          },
          ...prev.slice(0, 8) // Limit to last 8 logs
        ]);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const getRsiBadgeStyle = (rsi) => {
    if (!rsi) return 'text-slate-400';
    if (rsi < 30) return 'text-neongreen font-extrabold bg-emerald-950/20 px-2 py-0.5 border border-emerald-800/30 rounded';
    if (rsi > 70) return 'text-neonred font-extrabold bg-rose-950/20 px-2 py-0.5 border border-rose-800/30 rounded';
    return 'text-slate-400';
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Header Board */}
      <div className="glass-panel p-6 border-l-4 border-neongreen flex items-center justify-between shadow-[0_0_15px_rgba(0,192,118,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Radio className="text-neongreen animate-pulse" />
            <span>Technical Indicator & Signals Engine</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Real-time scanner tracking 14-period Relative Strength Indexes (RSI), MACD, and Bollinger envelopes crossovers.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-900 border border-darkborder px-4 py-2 rounded-xl text-xs font-mono">
          <Activity size={14} className="text-neongreen animate-spin" />
          <span>Active Scanner loops synchronized</span>
        </div>
      </div>

      {/* 2. Signals Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Table of all active indices (8 cols) */}
        <div className="lg:col-span-8 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
            Unified Indicator Matrix
          </h4>

          {loading ? (
            <div className="py-20 text-center">
              <span className="text-slate-500 font-mono">Connecting pipeline scanners...</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-darkborder text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                    <th className="pb-3">Symbol</th>
                    <th className="pb-3">Market Rate</th>
                    <th className="pb-3">RSI (14)</th>
                    <th className="pb-3">MACD Line</th>
                    <th className="pb-3">Bollinger Upper</th>
                    <th className="pb-3">Bollinger Lower</th>
                    <th className="pb-3 text-right">Auto Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-darkborder font-medium font-mono">
                  {Object.entries(indicatorLogs).map(([sym, data]) => (
                    <tr key={sym} className="text-slate-300 hover:bg-zinc-900/30 transition-colors">
                      <td className="py-3.5 font-bold font-sans text-white">{sym}</td>
                      <td className="py-3.5">${data.price.toLocaleString()}</td>
                      <td className="py-3.5">
                        <span className={getRsiBadgeStyle(data.indicators?.rsi)}>
                          {data.indicators?.rsi ? data.indicators.rsi.toFixed(2) : '50.00'}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className={data.indicators?.macd >= 0 ? 'text-neongreen' : 'text-neonred'}>
                          {data.indicators?.macd ? data.indicators.macd.toFixed(3) : '0.000'}
                        </span>
                      </td>
                      <td className="py-3.5 text-slate-400">
                        ${data.indicators?.bollingerUpper ? data.indicators.bollingerUpper.toLocaleString() : '0.00'}
                      </td>
                      <td className="py-3.5 text-slate-400">
                        ${data.indicators?.bollingerLower ? data.indicators.bollingerLower.toLocaleString() : '0.00'}
                      </td>
                      <td className="py-3.5 text-right font-sans">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                          data.signal === 'BUY' 
                            ? 'bg-emerald-950/20 text-neongreen border border-emerald-800/30' 
                            : data.signal === 'SELL' 
                            ? 'bg-rose-950/20 text-neonred border border-rose-800/30' 
                            : 'bg-zinc-900 text-slate-500 border border-darkborder'
                        }`}>
                          {data.signal}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Crossover Alerts timeline feed (4 cols) */}
        <div className="lg:col-span-4 glass-panel p-6 flex flex-col justify-between min-h-[350px]">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
              Real-time Crossover Feed
            </h4>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {recentCrossovers.length === 0 ? (
                <div className="text-center py-16 bg-zinc-900/30 rounded-xl border border-darkborder">
                  <AlertTriangle size={18} className="text-slate-600 mx-auto mb-2" />
                  <p className="text-[10px] text-slate-500">Waiting for live indicator threshold crossover breaks...</p>
                </div>
              ) : (
                recentCrossovers.map((alert) => (
                  <div key={alert._id} className="bg-zinc-900/60 p-3 rounded-lg border border-darkborder flex items-start gap-2.5">
                    <ChevronRight size={14} className="text-neoncyan shrink-0 mt-0.5" />
                    <div className="text-[10px] leading-relaxed">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="text-white font-sans">{alert.symbol}</span>
                        <span className={`text-[9px] px-1 rounded ${alert.type === 'BUY' ? 'bg-emerald-950/20 text-neongreen' : 'bg-rose-950/20 text-neonred'}`}>
                          {alert.type}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-1 font-mono">{alert.desc}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="text-[9px] text-slate-500 font-mono text-center pt-4 border-t border-darkborder mt-4">
            * Scanned on tick candle closures.
          </div>
        </div>

      </div>

    </div>
  );
};

export default Signals;
