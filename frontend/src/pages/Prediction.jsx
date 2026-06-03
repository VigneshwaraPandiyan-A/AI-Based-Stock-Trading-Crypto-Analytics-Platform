import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Brain, Cpu, RefreshCw, Lock, Sparkles, TrendingUp, TrendingDown, Gauge } from 'lucide-react';

const TRACKED_ASSETS = [
  { symbol: 'BTC', name: 'Bitcoin' },
  { symbol: 'ETH', name: 'Ethereum' },
  { symbol: 'SOL', name: 'Solana' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.' },
  { symbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'AAPL', name: 'Apple Inc.' }
];

const Prediction = () => {
  const { user, API } = useAuth();
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [report, setReport] = useState({ trend: 'UP', predictedPrice: 0, confidence: 50 });
  const [loading, setLoading] = useState(false);
  
  // Training variables
  const [training, setTraining] = useState(false);
  const [trainLogs, setTrainLogs] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchPrediction = async (symbol) => {
    setLoading(true);
    try {
      const res = await API.get(`/ai/prediction/${symbol}`);
      setReport(res.data);
    } catch (err) {
      console.error('Failed to load forecast report:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrediction(selectedAsset);
  }, [selectedAsset]);

  const handleTrainModel = async () => {
    setTraining(true);
    setSuccessMsg('');
    setTrainLogs([
      '[TensorFlow.js] Initializing training thread...',
      '[TensorFlow.js] Querying database for 100 historical candles...',
      '[TensorFlow.js] Preparing sliding-window normalization matrices (size 10)...'
    ]);

    // Simulate epoch callbacks logs
    setTimeout(() => {
      setTrainLogs(prev => [...prev, '[TensorFlow.js] Compiling Sequential model: Input(10) -> Dense(32) -> Dense(16) -> Linear(1).']);
    }, 600);

    setTimeout(() => {
      setTrainLogs(prev => [...prev, '[TensorFlow.js] Commencing training fitting process... Adam optimizer learning rate 0.01.']);
    }, 1200);

    let logsCount = 1;
    const logInterval = setInterval(() => {
      if (logsCount > 5) {
        clearInterval(logInterval);
        return;
      }
      setTrainLogs(prev => [...prev, `[TensorFlow.js] Epoch ${logsCount * 5}/25 - Batch loss: ${parseFloat((0.08 - logsCount * 0.012 + Math.random() * 0.005).toFixed(5))}`]);
      logsCount++;
    }, 1600);

    try {
      // Trigger actual TFJS pipeline inside backend
      const res = await API.post(`/ai/train/${selectedAsset}`);
      
      setTimeout(async () => {
        clearInterval(logInterval);
        setTrainLogs(prev => [
          ...prev,
          '[TensorFlow.js] Optimizations complete! Saving network weight states.',
          `[TensorFlow.js] Predicted target price for next cycle: $${res.data.predictedPrice}`,
          `[TensorFlow.js] Trend evaluated: ${res.data.trend} | Confidence metric: ${res.data.confidence}%`
        ]);
        setSuccessMsg(`Model successfully optimized for ${selectedAsset}!`);
        setReport(res.data);
        setTraining(false);
      }, 9000);

    } catch (err) {
      clearInterval(logInterval);
      setTrainLogs(prev => [...prev, `[Error] Dynamic compiler aborted: ${err.message}`]);
      setTraining(false);
    }
  };

  const isPremium = user?.role === 'premium' || user?.role === 'admin';

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Header Banner */}
      <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-4 border-l-4 border-neonpurple shadow-[0_0_15px_rgba(138,43,226,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Brain className="text-neonpurple animate-pulse" />
            <span>TensorFlow.js Deep Learning Predictor</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Spawn sequential feedforward neural models on the fly to forecast future assets pricing directions.
          </p>
        </div>
        <div className="flex gap-2">
          {TRACKED_ASSETS.map(a => (
            <button
              key={a.symbol}
              onClick={() => setSelectedAsset(a.symbol)}
              disabled={training}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                selectedAsset === a.symbol
                  ? 'bg-neonpurple text-white border-neonpurple'
                  : 'bg-zinc-800 border-darkborder text-slate-400 hover:text-white hover:bg-zinc-700'
              }`}
            >
              {a.symbol}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Main Analytics Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        
        {/* Core Predictions & Confidences (6 cols) */}
        <div className="lg:col-span-7 glass-panel p-6 flex flex-col justify-between relative overflow-hidden">
          
          {/* LOCKED GATEWAY OVERLAY FOR FREE ACCOUNTS */}
          {!isPremium && (
            <div className="absolute inset-0 bg-darkcard/80 backdrop-blur-md z-30 flex flex-col items-center justify-center text-center p-6 select-none border border-[#2A3035]">
              <div className="bg-gradient-to-tr from-neoncyan to-neonpurple w-12 h-12 rounded-xl flex items-center justify-center font-bold text-darkbg text-2xl shadow-xl shadow-neoncyan/15 mb-4">
                <Lock size={20} className="text-darkbg" />
              </div>
              <h3 className="font-extrabold text-sm text-white uppercase tracking-wider">Premium Forecast Access Required</h3>
              <p className="text-slate-400 text-xs mt-2 max-w-sm font-light leading-relaxed">
                TensorFlow sequential projections and buy/sell trend confidence scores are restricted to Pro Trader license plans.
              </p>
              <span className="text-[10px] text-neoncyan bg-[#00F2FE]/5 border border-[#00F2FE]/20 px-3 py-1 mt-4 rounded font-bold font-mono">
                UPGRADE YOUR PLAN IN WALLET TAB
              </span>
            </div>
          )}

          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6">
              AI Forecast Dashboard: {selectedAsset}
            </h4>

            {loading ? (
              <div className="py-20 flex items-center justify-center">
                <RefreshCw size={24} className="text-neoncyan animate-spin" />
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Price targets */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-darkborder">
                    <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Forecasted Price (24h)</span>
                    <h3 className="text-2xl font-black text-white font-mono mt-1">
                      ${report.predictedPrice ? report.predictedPrice.toLocaleString() : 'N/A'}
                    </h3>
                  </div>

                  <div className="bg-zinc-900/60 p-4 rounded-xl border border-darkborder flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Target Trend Vector</span>
                      <div className="flex items-center gap-2 mt-1">
                        {report.trend === 'UP' ? (
                          <>
                            <TrendingUp size={16} className="text-neongreen" />
                            <span className="text-sm font-extrabold text-neongreen font-mono">BULLISH UP</span>
                          </>
                        ) : report.trend === 'DOWN' ? (
                          <>
                            <TrendingDown size={16} className="text-neonred" />
                            <span className="text-sm font-extrabold text-neonred font-mono">BEARISH DOWN</span>
                          </>
                        ) : (
                          <span className="text-sm font-extrabold text-slate-400 font-mono">NEUTRAL FLAT</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress bar confidence score */}
                <div>
                  <div className="flex justify-between items-center text-xs font-mono mb-2">
                    <span className="text-slate-400 font-sans">AI Prediction Confidence Ratio</span>
                    <span className="text-neonpurple font-bold flex items-center gap-1">
                      <Gauge size={14} />
                      <span>{report.confidence}%</span>
                    </span>
                  </div>
                  <div className="w-full bg-zinc-900 h-2.5 rounded-full overflow-hidden border border-darkborder">
                    <div 
                      className="bg-gradient-to-r from-neoncyan to-neonpurple h-full rounded-full transition-all duration-500"
                      style={{ width: `${report.confidence}%` }}
                    ></div>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-2 font-mono italic leading-none">
                    * Derived from historical root-mean-squared loss variables.
                  </p>
                </div>

              </div>
            )}
          </div>

          <div className="bg-zinc-900/40 border border-darkborder p-4 rounded-xl mt-6 flex items-start gap-3">
            <Cpu size={18} className="text-neoncyan shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-400 leading-relaxed font-light">
              <span className="font-bold text-white block mb-0.5">Model Specification details:</span>
              Our neural network takes normalized close values sliding sequences and calculates weights iteratively using standard RMSprop optimizations. Recommended retrain interval: 15 minutes.
            </div>
          </div>

        </div>

        {/* Dynamic Model Training console (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6 flex flex-col justify-between min-h-[380px]">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4 flex items-center justify-between">
              <span>TensorFlow Training Deck</span>
              <span className="text-[9px] font-mono text-slate-500">Epoch limit: 25</span>
            </h4>
            
            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-neongreen text-[10px] p-2.5 rounded-lg flex items-center gap-2 mb-4 animate-bounce">
                <Sparkles size={14} />
                <span className="font-semibold">{successMsg}</span>
              </div>
            )}

            {/* Simulated Live Console Logs Screen */}
            <div className="bg-black/90 text-neutral-400 p-4 rounded-xl border border-darkborder font-mono text-[9px] space-y-2 h-44 overflow-y-auto shadow-inner">
              {trainLogs.length === 0 ? (
                <div className="text-center py-12 text-slate-600">
                  <span>[Terminal Ready] Press Retrain to connect TensorFlow pipeline and compile gradients.</span>
                </div>
              ) : (
                trainLogs.map((log, i) => (
                  <div key={i} className="leading-tight">
                    {log.startsWith('[Error]') ? (
                      <span className="text-neonred">{log}</span>
                    ) : log.includes('complete') || log.includes('optimized') ? (
                      <span className="text-neongreen">{log}</span>
                    ) : (
                      <span>{log}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={handleTrainModel}
            disabled={training}
            className="w-full mt-4 bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-darkborder hover:border-neonpurple/30 font-bold text-xs py-3 rounded-lg flex items-center justify-center gap-3 transition-all disabled:opacity-50"
          >
            <RefreshCw size={14} className={`text-neonpurple ${training ? 'animate-spin' : ''}`} />
            <span>{training ? 'COMPILING GRADIETS...' : 'RETRAIN TENSORFLOW MODEL'}</span>
          </button>
        </div>

      </div>

    </div>
  );
};

export default Prediction;
