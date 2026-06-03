import React from 'react';
import { LineChart, Brain, Radio, Play, ShieldAlert, Cpu, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Landing = ({ setCurrentPage }) => {
  const { isAuthenticated } = useAuth();

  const features = [
    { name: 'Live Ticker Desk', icon: LineChart, desc: 'Real-time stock and cryptocurrency pricing powered by tick-by-tick WebSockets and GBM models.', color: 'text-neoncyan' },
    { name: 'Neural Predictor', icon: Brain, desc: 'Train deep learning sequential regression networks on-demand inside your browser via TensorFlow.js.', color: 'text-neonpurple' },
    { name: 'Indicator Engine', icon: Radio, desc: 'Compute RSI, MACD, Bollinger Bands, and Stochastic Oscillators dynamically on every tick.', color: 'text-neongreen' },
    { name: 'Automated Bot Sim', icon: Play, desc: 'Configure and launch automated virtual robots running RSI momentum or EMA crossover strategy triggers.', color: 'text-neoncyan' },
    { name: 'Exposure Audit', icon: ShieldAlert, desc: 'Audit risk limits using Value-at-Risk (VaR), Sharpe Ratio equations, and drawdown indicators.', color: 'text-neonred' },
    { name: 'Pattern Recognizer', icon: Cpu, desc: 'AI-based candlestick analysis flagging Dojis, Hammers, Engulfings, and Shooting Stars automatically.', color: 'text-neonpurple' },
  ];

  return (
    <div className="min-h-screen bg-darkbg text-slate-100 grid-bg relative overflow-hidden flex flex-col justify-between">
      
      {/* Glow Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neoncyan/10 rounded-full blur-[120px] pointer-events-none animate-pulse-slow"></div>
      <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-neonpurple/10 rounded-full blur-[120px] pointer-events-none animate-pulse-slow"></div>

      {/* Main Hero Header */}
      <main className="max-w-6xl mx-auto px-6 py-20 z-10 flex flex-col items-center text-center grow justify-center">
        
        {/* Sparkle Badge */}
        <div className="flex items-center gap-2 bg-gradient-to-r from-neoncyan/15 to-neonpurple/15 border border-neoncyan/30 px-4 py-1.5 rounded-full text-xs font-bold text-neoncyan shadow-[0_0_15px_rgba(0,242,254,0.1)] mb-6 animate-bounce">
          <Sparkles size={14} />
          <span>REAL-TIME AI FINANCIAL INTELLIGENCE PLATFORM</span>
        </div>

        {/* Heading */}
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-none max-w-4xl">
          Empower Your Trades with{' '}
          <span className="bg-gradient-to-r from-neoncyan via-white to-neonpurple bg-clip-text text-transparent">
            Deep Learning AI
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-sm md:text-base text-slate-400 max-w-2xl font-light">
          A high-fidelity fintech workspace merging MERN capabilities, TensorFlow.js forecasting, Japanese candlestick pattern scanners, MetaMask wallets, and simulated bot trading.
        </p>

        {/* Action buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={() => setCurrentPage(isAuthenticated ? 'dashboard' : 'auth')}
            className="flex items-center gap-3 bg-gradient-to-r from-neoncyan to-neonpurple text-darkbg hover:scale-105 font-bold text-sm px-8 py-3.5 rounded-lg shadow-xl shadow-neoncyan/15 transition-transform"
          >
            <span>Enter Trading Desk</span>
            <ArrowRight size={16} />
          </button>
          
          <button
            onClick={() => {
              const el = document.getElementById('features');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="bg-zinc-800/40 hover:bg-zinc-800 text-slate-200 border border-darkborder font-semibold text-sm px-8 py-3.5 rounded-lg transition-colors"
          >
            Explore Features
          </button>
        </div>

        {/* Features Section */}
        <section id="features" className="mt-28 w-full scroll-mt-6">
          <h2 className="text-xl md:text-2xl font-bold mb-12 text-white">
            Comprehensive Analytical Modules
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div 
                  key={idx} 
                  className="glass-panel p-6 text-left hover:border-neoncyan/30 hover:shadow-[0_0_20px_rgba(0,242,254,0.05)] transition-all group"
                >
                  <div className={`p-2 w-10 h-10 rounded-lg bg-zinc-900 border border-darkborder flex items-center justify-center mb-4 ${feat.color} group-hover:scale-110 transition-transform`}>
                    <Icon size={20} />
                  </div>
                  <h3 className="font-bold text-sm text-white group-hover:text-neoncyan transition-colors">{feat.name}</h3>
                  <p className="text-slate-400 mt-2 text-xs font-light leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-darkborder py-6 z-10 text-center text-xs text-slate-500 font-mono">
        <p>© 2026 ANTIGRAVITY AI TRADING INC. BUILT FOR MODERN TRADERS.</p>
      </footer>

    </div>
  );
};

export default Landing;
