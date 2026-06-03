import React, { useState, useEffect, useRef } from 'react';
import { Bell, Wallet, UserCheck, Flame, X, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

const Header = () => {
  const { user, linkWeb3Wallet, API } = useAuth();
  const [ticks, setTicks] = useState({});
  const [prevPrices, setPrevPrices] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // 1. WebSocket Live Ticker listeners
  useEffect(() => {
    const socket = io('http://localhost:5000');
    
    socket.on('market-ticks', (data) => {
      setTicks(prevTicks => {
        // Cache previous prices to flash red/green
        const cachedPrices = {};
        Object.keys(prevTicks).forEach(sym => {
          cachedPrices[sym] = prevTicks[sym].price;
        });
        setPrevPrices(cachedPrices);
        return data;
      });
    });

    // Listen for live news sentiment triggers
    socket.on('new-article', (article) => {
      setNotifications(prev => [
        {
          _id: Math.random().toString(),
          title: `Sentiment Pulse: ${article.symbols.join(', ')}`,
          message: `${article.title} - Score: ${article.sentimentScore}`,
          type: 'system',
          timestamp: new Date()
        },
        ...prev
      ]);
    });

    // Listen for dynamic automated strategy closes
    socket.on('candle-closed', (event) => {
      setNotifications(prev => [
        {
          _id: Math.random().toString(),
          title: `Technical Signal: ${event.symbol}`,
          message: `RSI crossover evaluated: ${event.signal.type} (Confidence ${event.signal.confidence}%)`,
          type: 'signal',
          timestamp: new Date()
        },
        ...prev
      ]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // 2. Load historic notifications from DB on load
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const { data } = await API.get('/portfolio/transactions');
        // Convert transactions into a readable log
        const list = data.slice(0, 5).map(tx => ({
          _id: tx._id,
          title: `Transaction Completed: ${tx.type}`,
          message: `${tx.type} ${tx.quantity} ${tx.symbol} @ $${tx.price}`,
          type: 'signal',
          timestamp: new Date(tx.timestamp)
        }));
        setNotifications(list);
      } catch (err) {
        console.error('Failed to load notification alerts:', err.message);
      }
    };
    fetchNotifications();
  }, [user]);

  // Click outside listener to dismiss notifications dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleWalletLink = async () => {
    await linkWeb3Wallet();
  };

  const getTickerStyle = (symbol) => {
    const prev = prevPrices[symbol];
    const curr = ticks[symbol]?.price;
    if (!prev || !curr || prev === curr) return 'text-slate-300';
    return curr > prev ? 'text-neongreen font-bold scale-105 transition-transform' : 'text-neonred font-bold scale-105 transition-transform';
  };

  const unreadCount = notifications.length;

  return (
    <header className="bg-darkcard border-b border-darkborder h-16 flex flex-col justify-between relative z-40 select-none">
      
      {/* 1. Live Marquee Ticker Bar */}
      <div className="bg-[#0f1115] border-b border-darkborder h-7 text-[10px] flex items-center overflow-hidden font-mono tracking-wider font-semibold">
        <div className="flex items-center gap-1.5 px-3 border-r border-darkborder text-[#8A2BE2] shrink-0">
          <Flame size={12} className="animate-bounce" />
          <span>LIVE MARQUEE TICKERS:</span>
        </div>
        <div className="flex gap-8 px-6 animate-marquee whitespace-nowrap">
          {Object.entries(ticks).map(([symbol, data]) => (
            <div key={symbol} className="flex items-center gap-2">
              <span className="text-slate-400">{symbol}</span>
              <span className={getTickerStyle(symbol)}>${data.price}</span>
              <span className={`text-[9px] ${data.change24h >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
                {data.change24h >= 0 ? '+' : ''}{data.change24h}%
              </span>
            </div>
          ))}
          {/* Duplicate loop to support infinite smooth scroll spacing */}
          {Object.entries(ticks).map(([symbol, data]) => (
            <div key={symbol + '_dup'} className="flex items-center gap-2">
              <span className="text-slate-400">{symbol}</span>
              <span className={getTickerStyle(symbol)}>${data.price}</span>
              <span className={`text-[9px] ${data.change24h >= 0 ? 'text-neongreen' : 'text-neonred'}`}>
                {data.change24h >= 0 ? '+' : ''}{data.change24h}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Top Header Navigation Controls */}
      <div className="flex items-center justify-between px-6 py-2 h-9 grow">
        <div className="flex items-center gap-2">
          {user?.role === 'premium' ? (
            <span className="bg-gradient-to-r from-neoncyan to-neonpurple text-darkbg text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full shadow-lg shadow-neoncyan/15 animate-pulse-slow">
              PRO TRADER ACTIVE
            </span>
          ) : (
            <span className="bg-zinc-800 text-slate-400 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border border-darkborder">
              Free Account
            </span>
          )}
        </div>

        {/* Action Tray */}
        <div className="flex items-center gap-4 relative">
          
          {/* Web3 Connect Wallet Button */}
          {user?.walletAddress ? (
            <div className="flex items-center gap-2 bg-[#00F2FE]/5 border border-[#00F2FE]/20 text-neoncyan px-3 py-1 rounded-lg text-xs font-mono">
              <UserCheck size={14} />
              <span>{user.walletAddress.substring(0, 6)}...{user.walletAddress.substring(user.walletAddress.length - 4)}</span>
            </div>
          ) : (
            <button
              onClick={handleWalletLink}
              className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-darkborder px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            >
              <Wallet size={14} className="text-slate-400" />
              <span>Link MetaMask</span>
            </button>
          )}

          {/* Notifications Dropdown */}
          <div ref={dropdownRef}>
            <button 
              onClick={() => setShowDropdown(!showDropdown)}
              className="relative p-1.5 text-slate-400 hover:text-white bg-zinc-800/40 rounded-lg hover:bg-zinc-800 border border-darkborder transition-colors"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-neoncyan text-darkbg font-extrabold text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-darkcard">
                  {unreadCount}
                </span>
              )}
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-3 w-80 bg-darkcard border border-darkborder shadow-2xl rounded-xl p-4 overflow-hidden z-50 animate-glow">
                <div className="flex items-center justify-between pb-3 border-b border-darkborder">
                  <h4 className="font-bold text-xs text-white">Security Alerts & Signals</h4>
                  <button 
                    onClick={() => setNotifications([])}
                    className="text-[10px] text-neoncyan hover:underline"
                  >
                    Clear All
                  </button>
                </div>
                
                <div className="mt-3 space-y-3 max-h-60 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-xs text-slate-500">No active signal logs or security alerts.</p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div key={notif._id} className="text-xs bg-zinc-900/60 p-2.5 rounded-lg border border-darkborder relative">
                        <button 
                          onClick={() => setNotifications(notifications.filter(n => n._id !== notif._id))}
                          className="absolute top-1.5 right-1.5 text-slate-500 hover:text-white"
                        >
                          <X size={12} />
                        </button>
                        <p className="font-bold text-[11px] text-neoncyan pr-3 truncate">{notif.title}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{notif.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
      
    </header>
  );
};

export default Header;
