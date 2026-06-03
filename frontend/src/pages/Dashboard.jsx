import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { 
  TrendingUp, TrendingDown, DollarSign, Activity, 
  ArrowUpRight, AlertCircle, ShoppingCart, Info, CheckCircle
} from 'lucide-react';

// Chart.js imports
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, Title, Tooltip, Legend, Filler
);

const TRACKED_ASSETS = [
  { symbol: 'BTC', name: 'Bitcoin', type: 'crypto' },
  { symbol: 'ETH', name: 'Ethereum', type: 'crypto' },
  { symbol: 'SOL', name: 'Solana', type: 'crypto' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', type: 'stock' },
  { symbol: 'TSLA', name: 'Tesla Inc.', type: 'stock' },
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
];

const Dashboard = () => {
  const { user, API } = useAuth();
  
  // Selection states
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [timeline, setTimeline] = useState([]);
  const [detectedPatterns, setDetectedPatterns] = useState([]);
  const [latestSignal, setLatestSignal] = useState({ type: 'HOLD', confidence: 50 });
  const [orderBook, setOrderBook] = useState({ asks: [], bids: [] });
  const [liveTicks, setLiveTicks] = useState({});
  const [historicalForecast, setHistoricalForecast] = useState([]);

  // Trade ticket states
  const [tradeSide, setTradeSide] = useState('BUY');
  const [tradeQuantity, setTradeQuantity] = useState(1);
  const [loadingTrade, setLoadingTrade] = useState(false);
  const [tradeError, setTradeError] = useState('');
  const [tradeSuccess, setTradeSuccess] = useState('');

  // 1. Fetch historical database candles & indicator reports
  const fetchHistoricalData = async (symbol) => {
    try {
      const { data } = await API.get(`/ai/candles/${symbol}?limit=35`);
      setTimeline(data.timeline);
      setDetectedPatterns(data.detectedPatterns);
      
      // Fetch dynamic TFJS forecast projections
      const fRes = await API.get(`/ai/forecast/${symbol}`);
      setHistoricalForecast(fRes.data);
    } catch (err) {
      console.error('Failed to retrieve historical timeline data:', err.message);
    }
  };

  useEffect(() => {
    fetchHistoricalData(selectedAsset);
  }, [selectedAsset]);

  // 2. Connect live WebSocket Socket.IO streams
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('market-ticks', (ticks) => {
      setLiveTicks(ticks);
      
      // Update active asset's order book
      if (ticks[selectedAsset]) {
        setOrderBook(ticks[selectedAsset].orderBook);
      }
    });

    socket.on('candle-closed', (event) => {
      if (event.symbol === selectedAsset) {
        setTimeline(prev => {
          // Append closed candle and shift to maintain length
          const updated = [...prev, {
            time: event.candle.time,
            open: event.candle.open,
            high: event.candle.high,
            low: event.candle.low,
            close: event.candle.close,
            volume: event.candle.volume,
            indicators: event.indicators
          }];
          if (updated.length > 40) updated.shift();
          return updated;
        });
        setDetectedPatterns(event.patterns);
        setLatestSignal(event.signal);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedAsset]);

  // 3. Submit paper trade tickets
  const handleExecuteTrade = async (e) => {
    e.preventDefault();
    setLoadingTrade(true);
    setTradeError('');
    setTradeSuccess('');

    if (tradeQuantity <= 0) {
      setTradeError('Order quantity must be positive.');
      setLoadingTrade(false);
      return;
    }

    try {
      const { data } = await API.post('/portfolio/trade', {
        symbol: selectedAsset,
        side: tradeSide,
        quantity: parseFloat(tradeQuantity)
      });
      
      setTradeSuccess(`Trade executed! Transacted ${tradeQuantity} ${selectedAsset}.`);
      setTradeQuantity(1);
    } catch (err) {
      setTradeError(err.response?.data?.message || 'Transaction processing aborted.');
    } finally {
      setLoadingTrade(false);
    }
  };

  // Compile Chart data for prices + indicators
  const getPriceChartData = () => {
    if (timeline.length === 0) return { labels: [], datasets: [] };

    // Format timestamps: hh:mm
    const labels = timeline.map(t => new Date(t.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    
    // Create prediction coordinate array aligned at the end
    const emptyPadding = Array(timeline.length - 1).fill(null);
    const forecastCoords = [...emptyPadding, timeline[timeline.length - 1]?.close]
      .concat(historicalForecast.map(f => f.price));
      
    // Extend labels to plot forecast steps
    const extendedLabels = [...labels].concat(
      historicalForecast.map((_, i) => `F+${i+1}m`)
    );

    return {
      labels: extendedLabels,
      datasets: [
        {
          label: `${selectedAsset} Close Price`,
          data: timeline.map(t => t.close),
          borderColor: '#00F2FE',
          borderWidth: 2,
          pointRadius: 1,
          fill: false,
          yAxisID: 'y'
        },
        {
          label: 'Bollinger Upper',
          data: timeline.map(t => t.indicators?.bbUpper),
          borderColor: 'rgba(255, 255, 255, 0.15)',
          borderWidth: 1,
          borderDash: [5, 5],
          pointRadius: 0,
          fill: false,
          yAxisID: 'y'
        },
        {
          label: 'Bollinger Lower',
          data: timeline.map(t => t.indicators?.bbLower),
          borderColor: 'rgba(255, 255, 255, 0.15)',
          borderWidth: 1,
          borderDash: [5, 5],
          pointRadius: 0,
          fill: '-1', // Fill space to upper band
          backgroundColor: 'rgba(0, 242, 254, 0.02)',
          yAxisID: 'y'
        },
        {
          label: 'AI Forecast Extension',
          data: forecastCoords,
          borderColor: '#8A2BE2',
          borderWidth: 2,
          borderDash: [3, 3],
          pointRadius: 2,
          pointBackgroundColor: '#8A2BE2',
          fill: false,
          yAxisID: 'y'
        }
      ]
    };
  };

  const getVolumeChartData = () => {
    if (timeline.length === 0) return { labels: [], datasets: [] };
    const labels = timeline.map(t => new Date(t.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    
    return {
      labels,
      datasets: [
        {
          label: 'Volume',
          data: timeline.map(t => t.volume),
          backgroundColor: timeline.map((t, i) => {
            if (i === 0) return '#00C076';
            return t.close >= timeline[i - 1].close ? 'rgba(0, 192, 118, 0.4)' : 'rgba(255, 59, 48, 0.4)';
          }),
          borderWidth: 0
        }
      ]
    };
  };

  const currentAssetInfo = liveTicks[selectedAsset] || { price: 0, change24h: 0, high24h: 0, low24h: 0, volume24h: 0 };
  const currentPrice = currentAssetInfo.price;

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Market Overview Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Price Card */}
        <div className="glass-panel p-5 flex items-center justify-between border-l-4 border-neoncyan shadow-[0_0_15px_rgba(0,242,254,0.05)]">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Current Market Price</p>
            <h3 className="text-xl font-black text-white mt-1 font-mono">${currentPrice.toLocaleString()}</h3>
            <div className="flex items-center gap-1.5 mt-1">
              <Activity size={12} className="text-neoncyan animate-pulse" />
              <span className="text-[10px] text-slate-400">Tick feed synchronized</span>
            </div>
          </div>
          <div className="bg-zinc-900 border border-darkborder p-3 rounded-lg text-neoncyan shadow-inner">
            <DollarSign size={20} />
          </div>
        </div>

        {/* 24h Performance Card */}
        <div className="glass-panel p-5 flex items-center justify-between border-l-4 border-neongreen">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">24H Performance</p>
            <h3 className={`text-xl font-black mt-1 font-mono ${currentAssetInfo.change24h >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
              {currentAssetInfo.change24h >= 0 ? '+' : ''}{currentAssetInfo.change24h}%
            </h3>
            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
              {currentAssetInfo.change24h >= 0 ? <TrendingUp size={12} className="text-neongreen" /> : <TrendingDown size={12} className="text-neonred" />}
              <span>Compared to baseline</span>
            </p>
          </div>
          <div className={`p-3 rounded-lg border border-darkborder bg-zinc-900 ${currentAssetInfo.change24h >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
            <ArrowUpRight size={20} />
          </div>
        </div>

        {/* High/Low Card */}
        <div className="glass-panel p-5 border-l-4 border-yellow-500">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">24H High / Low spread</p>
          <div className="mt-2 flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-slate-500 text-[10px] block">24H HIGH</span>
              <span className="text-white font-bold">${currentAssetInfo.high24h.toLocaleString()}</span>
            </div>
            <div className="h-6 w-px bg-darkborder"></div>
            <div>
              <span className="text-slate-500 text-[10px] block">24H LOW</span>
              <span className="text-white font-bold">${currentAssetInfo.low24h.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* AI Signal Indicator */}
        <div className={`glass-panel p-5 border-l-4 ${latestSignal.type === 'BUY' ? 'border-neongreen' : latestSignal.type === 'SELL' ? 'border-neonred' : 'border-slate-500'}`}>
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Real-time Indicator Signal</p>
          <div className="flex items-center gap-3 mt-1.5">
            <span className={`text-base font-extrabold uppercase ${latestSignal.type === 'BUY' ? 'text-neongreen' : latestSignal.type === 'SELL' ? 'text-neonred' : 'text-slate-400'}`}>
              {latestSignal.type}
            </span>
            <span className="text-[10px] text-slate-400 bg-zinc-900 border border-darkborder px-2 py-0.5 rounded">
              Conf: {latestSignal.confidence}%
            </span>
          </div>
          <p className="text-[9px] text-slate-500 mt-1 leading-none font-mono">Evaluated from 14-period RSI & MACD</p>
        </div>

      </div>

      {/* 2. Main Workspace Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Ticker Selection Sidebar (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider pl-1">Select Tickers</p>
          <div className="flex lg:flex-col overflow-x-auto gap-2 lg:overflow-x-visible pb-2 lg:pb-0">
            {TRACKED_ASSETS.map((asset) => {
              const info = liveTicks[asset.symbol] || { price: 0, change24h: 0 };
              const isSelected = selectedAsset === asset.symbol;
              return (
                <button
                  key={asset.symbol}
                  onClick={() => setSelectedAsset(asset.symbol)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all shrink-0 lg:shrink ${
                    isSelected 
                      ? 'bg-gradient-to-r from-[#00F2FE]/10 to-[#8A2BE2]/10 border-neoncyan text-white shadow-lg shadow-neoncyan/5' 
                      : 'bg-darkcard border-darkborder text-slate-400 hover:text-white hover:bg-zinc-800/40'
                  }`}
                >
                  <div>
                    <span className="text-xs font-black block">{asset.symbol}</span>
                    <span className="text-[9px] text-slate-500 font-light block truncate max-w-[90px]">{asset.name}</span>
                  </div>
                  <div className="text-right pl-2 font-mono">
                    <span className="text-xs font-bold block text-white">${info.price.toLocaleString()}</span>
                    <span className={`text-[9px] ${info.change24h >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
                      {info.change24h >= 0 ? '+' : ''}{info.change24h}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Canvas Charts (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Price & Volatility Overlay Chart */}
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between pb-4 border-b border-darkborder mb-4">
              <h4 className="font-bold text-xs text-white uppercase tracking-wider">
                {selectedAsset} Price Trend & Volatility Bands
              </h4>
              <div className="flex gap-2">
                <span className="text-[9px] bg-[#00F2FE]/10 border border-[#00F2FE]/20 text-neoncyan px-2 py-0.5 rounded font-mono">
                  Bollinger overlay
                </span>
                <span className="text-[9px] bg-[#8A2BE2]/10 border border-[#8A2BE2]/20 text-neonpurple px-2 py-0.5 rounded font-mono">
                  TFJS Projected Curve
                </span>
              </div>
            </div>
            <div className="h-64 md:h-80 w-full">
              <Line 
                data={getPriceChartData()} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { grid: { color: 'rgba(255, 255, 255, 0.03)' }, ticks: { color: '#6B7280', font: { size: 10 } } },
                    y: { grid: { color: 'rgba(255, 255, 255, 0.03)' }, ticks: { color: '#6B7280', font: { size: 10 } } }
                  },
                  plugins: {
                    legend: { display: false },
                    tooltip: { backgroundColor: '#161A1E', titleColor: '#00F2FE', bodyColor: '#ffffff', borderColor: '#2A3035', borderWidth: 1 }
                  }
                }} 
              />
            </div>
          </div>

          {/* Dynamic Volumetric Chart */}
          <div className="glass-panel p-6">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider mb-4">
              Volume Stream Analytics
            </h4>
            <div className="h-24 w-full">
              <Bar 
                data={getVolumeChartData()} 
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { grid: { display: false }, ticks: { display: false } },
                    y: { grid: { display: false }, ticks: { display: false } }
                  },
                  plugins: {
                    legend: { display: false }
                  }
                }}
              />
            </div>
          </div>

        </div>

        {/* Right Order Book & Trade Ticket (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Live Order Book depth */}
          <div className="glass-panel p-5 font-mono">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-3 font-sans">
              Market Depth Spreads
            </h4>
            
            {/* Ask / Sells */}
            <div className="space-y-1 text-xs">
              {orderBook.asks.slice().reverse().map((ask, idx) => (
                <div key={`ask-${idx}`} className="flex justify-between text-neonred">
                  <span>${ask.price.toLocaleString()}</span>
                  <span>{ask.size}</span>
                </div>
              ))}
            </div>

            {/* Current Price Gap */}
            <div className="py-2 my-2 border-y border-darkborder text-center text-sm font-black text-white">
              ${currentPrice.toLocaleString()}
            </div>

            {/* Bids / Buys */}
            <div className="space-y-1 text-xs">
              {orderBook.bids.map((bid, idx) => (
                <div key={`bid-${idx}`} className="flex justify-between text-neongreen">
                  <span>${bid.price.toLocaleString()}</span>
                  <span>{bid.size}</span>
                </div>
              ))}
            </div>

          </div>

          {/* Trade Ticket Ticket Entry */}
          <div className="glass-panel p-5">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-3">
              Trade Execution Ticket
            </h4>

            {tradeError && (
              <div className="bg-red-500/10 border border-red-500/30 text-neonred text-[11px] p-2.5 rounded-lg flex gap-1.5 items-center mb-3">
                <AlertCircle size={14} className="shrink-0" />
                <span>{tradeError}</span>
              </div>
            )}
            {tradeSuccess && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-neongreen text-[11px] p-2.5 rounded-lg flex gap-1.5 items-center mb-3">
                <CheckCircle size={14} className="shrink-0" />
                <span>{tradeSuccess}</span>
              </div>
            )}

            <form onSubmit={handleExecuteTrade} className="space-y-4">
              
              {/* Selector Side */}
              <div className="grid grid-cols-2 gap-2 bg-zinc-900 p-1 border border-darkborder rounded-lg">
                <button
                  type="button"
                  onClick={() => setTradeSide('BUY')}
                  className={`py-1.5 text-center text-xs font-extrabold rounded-md transition-all ${
                    tradeSide === 'BUY' ? 'bg-neongreen text-darkbg shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setTradeSide('SELL')}
                  className={`py-1.5 text-center text-xs font-extrabold rounded-md transition-all ${
                    tradeSide === 'SELL' ? 'bg-neonred text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  SELL
                </button>
              </div>

              {/* Quantity */}
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Quantity Size</label>
                <input
                  type="number"
                  step="any"
                  value={tradeQuantity}
                  onChange={(e) => setTradeQuantity(e.target.value)}
                  className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2.5 outline-none font-mono mt-1"
                />
              </div>

              <div className="text-[10px] font-mono text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>MARKET RATE</span>
                  <span className="text-slate-300 font-bold">${currentPrice}</span>
                </div>
                <div className="flex justify-between">
                  <span>ESTIMATED VALUE</span>
                  <span className="text-slate-300 font-bold">${(currentPrice * tradeQuantity).toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingTrade}
                className={`w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-lg transition-transform hover:scale-[1.02] ${
                  tradeSide === 'BUY' ? 'bg-neongreen text-darkbg shadow-lg shadow-neongreen/15' : 'bg-neonred text-white shadow-lg shadow-neonred/15'
                }`}
              >
                <ShoppingCart size={14} />
                <span>{tradeSide === 'BUY' ? 'PLACE BUY ORDER' : 'PLACE SELL ORDER'}</span>
              </button>

            </form>
          </div>

        </div>

      </div>

      {/* 3. Candlestick Japanese Patterns scanner */}
      <div className="glass-panel p-6">
        <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4 flex items-center gap-2">
          <Info size={16} className="text-neonpurple" />
          <span>AI Japanese Candlestick Pattern Analyzer</span>
        </h4>
        
        {detectedPatterns.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No structural candlestick patterns detected in the current 1-minute timeline window.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {detectedPatterns.map((pat, idx) => (
              <div 
                key={idx} 
                className={`p-4 rounded-xl border ${
                  pat.sentiment === 'bullish' 
                    ? 'bg-emerald-950/10 border-emerald-800/30 text-neongreen' 
                    : pat.sentiment === 'bearish' 
                    ? 'bg-rose-950/10 border-rose-800/30 text-neonred' 
                    : 'bg-zinc-950/10 border-zinc-800/30 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider">{pat.pattern}</span>
                  <span className="text-[10px] bg-zinc-900 px-2 py-0.5 rounded font-bold font-mono">
                    {pat.confidence}% Conf
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 font-light leading-relaxed">{pat.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default Dashboard;
