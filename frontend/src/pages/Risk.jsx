import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, ShieldAlert, TrendingUp, HelpCircle, RefreshCw, Layers } from 'lucide-react';

const Risk = () => {
  const { API } = useAuth();
  const [report, setReport] = useState({
    portfolioRiskScore: 50,
    volatility: 0,
    sharpeRatio: 0,
    valueAtRisk: 0,
    drawdown: 0,
    diversificationScore: 100
  });
  const [loading, setLoading] = useState(true);

  // ATR calculator tool
  const [entryPrice, setEntryPrice] = useState(150);
  const [atr, setAtr] = useState(3.5);
  const [stopLossReport, setStopLossReport] = useState({ stopLoss: 143, takeProfit: 160.5 });

  const fetchRiskReport = async () => {
    setLoading(true);
    try {
      const res = await API.get('/risk');
      setReport(res.data);
    } catch (err) {
      console.error('Failed to calculate compliance analytics:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiskReport();
  }, []);

  // Update stop loss dynamically when inputs change
  useEffect(() => {
    const e = parseFloat(entryPrice) || 0;
    const a = parseFloat(atr) || 0;
    setStopLossReport({
      stopLoss: parseFloat((e - 2 * a).toFixed(2)),
      takeProfit: parseFloat((e + 3 * a).toFixed(2))
    });
  }, [entryPrice, atr]);

  const getRiskScoreColor = (score) => {
    if (score < 35) return 'text-neongreen bg-emerald-950/20 border-emerald-800/30';
    if (score < 70) return 'text-yellow-500 bg-yellow-950/20 border-yellow-800/30';
    return 'text-neonred bg-rose-950/20 border-rose-800/30';
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Title Banner */}
      <div className="glass-panel p-6 border-l-4 border-neonred flex items-center justify-between shadow-[0_0_15px_rgba(255,59,48,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Shield className="text-neonred animate-pulse" />
            <span>Risk Management & Compliance Engine</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Audit portfolio limits using Value-at-Risk (VaR) equations, Sharpe Ratio yield ratios, and drawdown indexes.
          </p>
        </div>
        <button
          onClick={fetchRiskReport}
          disabled={loading}
          className="bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-darkborder px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>RE-CALCULATE EXPOSURE</span>
        </button>
      </div>

      {/* 2. Main Risk Metrics Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Exposure summary gauges (4 cols) */}
        <div className="lg:col-span-4 glass-panel p-6 flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6 text-left">
              Portfolio Danger Score
            </h4>
            
            {/* Round animated metric frame */}
            <div className={`w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center mx-auto my-4 transition-colors ${getRiskScoreColor(report.portfolioRiskScore)}`}>
              <span className="text-3xl font-black font-mono leading-none">{report.portfolioRiskScore}</span>
              <span className="text-[9px] uppercase font-bold tracking-wider mt-1">Risk Rating</span>
            </div>

            <p className="text-[11px] text-slate-400 font-light max-w-xs leading-relaxed mt-4">
              Your overall exposure rating is derived from single-asset allocation concentration limits and weighted volatilities.
            </p>
          </div>

          <div className="w-full bg-zinc-900 border border-darkborder p-3 rounded-xl mt-6 flex gap-2.5 items-start text-left">
            <ShieldAlert size={16} className="text-yellow-500 shrink-0 mt-0.5" />
            <span className="text-[10px] text-slate-500 font-light leading-normal">
              Score below 35 is optimal. Score above 70 violates compliance safety targets and demands immediate diversification.
            </span>
          </div>
        </div>

        {/* Audit metrics lists (8 cols) */}
        <div className="lg:col-span-8 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6">
            exposure & Risk Metrics Scoreboard
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono text-xs">
            
            {/* Sharpe Ratio */}
            <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider font-sans">Sharpe Ratio Metric</span>
              <h3 className="text-xl font-black text-white mt-1">{report.sharpeRatio}</h3>
              <p className="text-[10px] text-slate-400 mt-2 font-sans font-light leading-relaxed">
                Represents average return yielded per unit of asset volatility. Higher than 1.5 is excellent.
              </p>
            </div>

            {/* Value at Risk */}
            <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider font-sans">1-Day Value at Risk (VaR)</span>
              <h3 className="text-xl font-black text-white mt-1">{report.valueAtRisk}%</h3>
              <p className="text-[10px] text-slate-400 mt-2 font-sans font-light leading-relaxed">
                95% probability peak loss boundary. You have a 5% chance of losing more than {report.valueAtRisk}% in 1 trading day.
              </p>
            </div>

            {/* Annual Volatility */}
            <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider font-sans">weighted Volatility index</span>
              <h3 className="text-xl font-black text-white mt-1">{report.volatility}%</h3>
              <p className="text-[10px] text-slate-400 mt-2 font-sans font-light leading-relaxed">
                Annualized standard deviation index tracking prices dispersion margins. Crypto assets skew this index up.
              </p>
            </div>

            {/* Diversification Score */}
            <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider font-sans">Diversification Score</span>
              <h3 className="text-xl font-black text-white mt-1">{report.diversificationScore}/100</h3>
              <p className="text-[10px] text-slate-400 mt-2 font-sans font-light leading-relaxed">
                Rates risk mitigation dispersion. Concentrating assets in a single token penalizes this rating heavily.
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* 3. ATR Stop Loss builder */}
      <div className="glass-panel p-6">
        <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6 flex items-center gap-2 font-sans">
          <Layers size={16} className="text-neoncyan" />
          <span>ATR-based Stop-Loss & Target calculator</span>
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          
          {/* Inputs (6 cols) */}
          <div className="md:col-span-6 space-y-4">
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Input entry prices and dynamic Average True Range (ATR) calculated from indicators engine to compute optimized stop boundaries.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Entry Price (USD)</label>
                <input
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Current ATR value</label>
                <input
                  type="number"
                  step="any"
                  value={atr}
                  onChange={(e) => setAtr(e.target.value)}
                  className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                />
              </div>
            </div>
          </div>

          {/* Results (6 cols) */}
          <div className="md:col-span-6 grid grid-cols-2 gap-4 font-mono">
            
            {/* Stop Loss */}
            <div className="p-4 bg-rose-950/10 border border-rose-800/30 text-neonred rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-400 font-sans block tracking-wider">Stop Loss (2 * ATR)</span>
              <span className="text-xl font-black block mt-1">${stopLossReport.stopLoss}</span>
              <span className="text-[9px] font-sans mt-1 block">Maximum risk boundary</span>
            </div>

            {/* Take Profit */}
            <div className="p-4 bg-emerald-950/10 border border-emerald-800/30 text-neongreen rounded-xl">
              <span className="text-[9px] uppercase font-bold text-slate-400 font-sans block tracking-wider">Take Profit (3 * ATR)</span>
              <span className="text-xl font-black block mt-1">${stopLossReport.takeProfit}</span>
              <span className="text-[9px] font-sans mt-1 block">Reward extraction target</span>
            </div>

          </div>

        </div>
      </div>

    </div>
  );
};

export default Risk;
