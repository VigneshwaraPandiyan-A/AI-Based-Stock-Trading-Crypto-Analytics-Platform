import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Pie, Line } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip as ChartTooltip, Legend as ChartLegend } from 'chart.js';
import { Wallet, TrendingUp, DollarSign, PlusCircle, ArrowUpRight, ArrowDownRight } from 'lucide-react';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

const Portfolio = () => {
  const { API } = useAuth();
  const [data, setData] = useState({ cashBalance: 100000, totalAssetsValue: 0, totalPortfolioValue: 100000, roi: 0, assets: [] });
  const [txHistory, setTxHistory] = useState([]);
  
  // Deposit field
  const [depositAmt, setDepositAmt] = useState(10000);
  const [loadingDep, setLoadingDep] = useState(false);
  const [successDep, setSuccessDep] = useState('');

  const fetchPortfolio = async () => {
    try {
      const res = await API.get('/portfolio');
      setData(res.data);
      
      const txRes = await API.get('/portfolio/transactions');
      setTxHistory(txRes.data);
    } catch (err) {
      console.error('Failed to load portfolio workspace:', err.message);
    }
  };

  useEffect(() => {
    fetchPortfolio();
  }, []);

  const handleDeposit = async (e) => {
    e.preventDefault();
    setLoadingDep(true);
    setSuccessDep('');
    try {
      const res = await API.post('/portfolio/fund', { amount: parseFloat(depositAmt) });
      setSuccessDep(`Virtual credit transacted! Portfolio balance updated.`);
      fetchPortfolio();
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDep(false);
    }
  };

  // Compile Pie chart for allocations
  const getPieChartData = () => {
    const labels = ['Virtual USD Cash'];
    const values = [data.cashBalance];
    const colors = ['rgba(255, 255, 255, 0.05)'];
    const borders = ['#2A3035'];

    const assetColors = [
      'rgba(0, 242, 254, 0.6)',   // cyan
      'rgba(138, 43, 226, 0.6)',  // purple
      'rgba(0, 192, 118, 0.6)',   // green
      'rgba(234, 179, 8, 0.6)',    // yellow
      'rgba(239, 68, 68, 0.6)',    // red
    ];

    data.assets.forEach((asset, idx) => {
      labels.push(asset.symbol);
      values.push(asset.totalValue);
      colors.push(assetColors[idx % assetColors.length]);
      borders.push('#2A3035');
    });

    return {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          borderColor: borders,
          borderWidth: 1
        }
      ]
    };
  };

  // Mock ROI curve for visual performance history
  const getRoiChartData = () => {
    const labels = ['Init', 'W1', 'W2', 'W3', 'W4', 'W5', 'Live'];
    const startVal = 100000;
    const endVal = data.totalPortfolioValue;
    const diff = endVal - startVal;
    
    // Generate linear steps with slight random ripples
    const dataset = [
      startVal,
      startVal + diff * 0.15 + (Math.random() - 0.5) * 2000,
      startVal + diff * 0.35 + (Math.random() - 0.5) * 4000,
      startVal + diff * 0.55 + (Math.random() - 0.5) * 3000,
      startVal + diff * 0.70 + (Math.random() - 0.5) * 5000,
      startVal + diff * 0.85 + (Math.random() - 0.5) * 2000,
      endVal
    ];

    return {
      labels,
      datasets: [
        {
          label: 'Net Balance Value ($)',
          data: dataset,
          borderColor: '#00C076',
          backgroundColor: 'rgba(0, 192, 118, 0.05)',
          fill: true,
          borderWidth: 2,
          pointRadius: 2
        }
      ]
    };
  };

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Value Summary Marquee */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Net Asset Value */}
        <div className="glass-panel p-6 border-l-4 border-neoncyan flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Net Portfolio Value</span>
            <h2 className="text-2xl font-black text-white mt-1 font-mono">${data.totalPortfolioValue.toLocaleString()}</h2>
            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
              <span>Paper cash + transacted holdings</span>
            </p>
          </div>
          <div className="p-3 bg-zinc-900 border border-darkborder rounded-lg text-neoncyan">
            <Wallet size={22} />
          </div>
        </div>

        {/* Aggregate Assets Holdings */}
        <div className="glass-panel p-6 border-l-4 border-neonpurple flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Asset Holdings Valuation</span>
            <h2 className="text-2xl font-black text-white mt-1 font-mono">${data.totalAssetsValue.toLocaleString()}</h2>
            <p className="text-[10px] text-slate-400 mt-1">
              Virtual assets market pricing
            </p>
          </div>
          <div className="p-3 bg-zinc-900 border border-darkborder rounded-lg text-neonpurple">
            <TrendingUp size={22} />
          </div>
        </div>

        {/* Net ROI Yield */}
        <div className="glass-panel p-6 border-l-4 border-neongreen flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Simulated Return on Investment</span>
            <h2 className={`text-2xl font-black mt-1 font-mono ${data.roi >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
              {data.roi >= 0 ? '+' : ''}{data.roi}%
            </h2>
            <p className="text-[10px] text-slate-400 mt-1">
              Compared to baseline capital base
            </p>
          </div>
          <div className={`p-3 rounded-lg border border-darkborder bg-zinc-900 ${data.roi >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
            <DollarSign size={22} />
          </div>
        </div>

      </div>

      {/* 2. Visual Allocation Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Pie Allocation Distribution (4 cols) */}
        <div className="lg:col-span-4 glass-panel p-6 flex flex-col justify-between">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
            Asset Distribution Allocations
          </h4>
          <div className="w-56 h-56 mx-auto flex items-center justify-center">
            {data.assets.length === 0 ? (
              <p className="text-xs text-slate-500 italic text-center">Portfolio contains only USD cash. Complete trades to populate.</p>
            ) : (
              <Pie 
                data={getPieChartData()} 
                options={{
                  plugins: {
                    legend: { display: false }
                  }
                }}
              />
            )}
          </div>
          <div className="mt-4 space-y-1.5 text-[10px] font-mono max-h-24 overflow-y-auto">
            <div className="flex justify-between text-slate-400">
              <span>Cash Balance:</span>
              <span className="text-white font-bold">${data.cashBalance.toLocaleString()}</span>
            </div>
            {data.assets.map(a => (
              <div key={a.symbol} className="flex justify-between text-slate-400">
                <span>{a.symbol} Weight:</span>
                <span className="text-white font-bold">${a.totalValue.toLocaleString()} ({((a.totalValue / data.totalPortfolioValue)*100).toFixed(1)}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Line Performance Curve (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
            Valuation Growth & ROI curve
          </h4>
          <div className="h-60 w-full">
            <Line 
              data={getRoiChartData()}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  x: { grid: { color: 'rgba(255, 255, 255, 0.02)' }, ticks: { color: '#6B7280', font: { size: 9 } } },
                  y: { grid: { color: 'rgba(255, 255, 255, 0.02)' }, ticks: { color: '#6B7280', font: { size: 9 } } }
                },
                plugins: {
                  legend: { display: false }
                }
              }}
            />
          </div>
        </div>

        {/* Paper Funding Center (3 cols) */}
        <div className="lg:col-span-3 glass-panel p-6 flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
              Simulated Capital Credit
            </h4>
            <p className="text-xs text-slate-400 font-light leading-relaxed">
              Deposit paper funds instantly to launch bigger trades, scale up automated bots, or experiment with complex strategies.
            </p>

            {successDep && (
              <div className="mt-3 bg-emerald-500/10 border border-emerald-500/30 text-neongreen text-[10px] p-2 rounded-lg flex items-center gap-1.5 animate-pulse">
                <span>{successDep}</span>
              </div>
            )}

            <form onSubmit={handleDeposit} className="mt-4 space-y-3">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Deposit Value (USD)</label>
                <input
                  type="number"
                  value={depositAmt}
                  onChange={(e) => setDepositAmt(e.target.value)}
                  className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                />
              </div>
              <button
                type="submit"
                disabled={loadingDep}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-darkborder font-bold text-xs py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <PlusCircle size={14} className="text-neoncyan" />
                <span>Sync Credit Deposit</span>
              </button>
            </form>
          </div>
          <div className="text-[9px] text-slate-500 font-mono text-center pt-4">
            No real card credentials are required.
          </div>
        </div>

      </div>

      {/* 3. Holdings Data Table */}
      <div className="glass-panel p-6">
        <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
          Active Paper Assets Positions
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-darkborder text-slate-500 font-mono text-[10px] uppercase tracking-wider">
                <th className="pb-3">Symbol</th>
                <th className="pb-3">Asset Type</th>
                <th className="pb-3">Qty held</th>
                <th className="pb-3">Avg purchase cost</th>
                <th className="pb-3">Live market price</th>
                <th className="pb-3">Valuation</th>
                <th className="pb-3 text-right">P&L yield</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-darkborder font-medium">
              {data.assets.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-6 text-center text-slate-500 italic">No open paper trading positions. Place orders on the trading desk.</td>
                </tr>
              ) : (
                data.assets.map(asset => (
                  <tr key={asset.symbol} className="text-slate-300 hover:bg-zinc-900/30 transition-colors">
                    <td className="py-3.5 font-bold text-white">{asset.symbol}</td>
                    <td className="py-3.5 uppercase text-slate-500 text-[10px] font-mono">{asset.type}</td>
                    <td className="py-3.5 font-mono">{asset.quantity}</td>
                    <td className="py-3.5 font-mono">${asset.averageBuyPrice.toLocaleString()}</td>
                    <td className="py-3.5 font-mono">${asset.currentPrice.toLocaleString()}</td>
                    <td className="py-3.5 font-mono text-white">${asset.totalValue.toLocaleString()}</td>
                    <td className={`py-3.5 text-right font-mono font-bold ${asset.pnl >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
                      <div className="flex items-center justify-end gap-1">
                        {asset.pnl >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        <span>${asset.pnl.toLocaleString()} ({asset.pnlPercent}%)</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Portfolio;
