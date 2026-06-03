import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { Globe, Search, ArrowRight, Flame, Smile, AlertCircle, HelpCircle } from 'lucide-react';

const TRACKED_SYMBOLS = ['ALL', 'BTC', 'ETH', 'SOL', 'NVDA', 'TSLA', 'AAPL', 'MSFT', 'AMZN'];

const News = () => {
  const { API } = useAuth();
  const [articles, setArticles] = useState([]);
  const [sentimentIndex, setSentimentIndex] = useState(0);
  const [filterSymbol, setFilterSymbol] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const symQuery = filterSymbol !== 'ALL' ? `?symbol=${filterSymbol}` : '';
      const res = await API.get(`/news${symQuery}`);
      setArticles(res.data);
      
      const sentRes = await API.get('/news/sentiment');
      setSentimentIndex(sentRes.data.sentimentIndex);
    } catch (err) {
      console.error('Failed to load news workspace timeline:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [filterSymbol]);

  // Connect live WebSocket news feed
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('new-article', (article) => {
      // Append article if matching current filter symbol
      if (filterSymbol === 'ALL' || article.symbols.includes(filterSymbol)) {
        setArticles(prev => [article, ...prev.slice(0, 15)]); // maintain bounds
      }
      
      // Refresh overall sentiment index
      API.get('/news/sentiment').then(res => setSentimentIndex(res.data.sentimentIndex));
    });

    return () => {
      socket.disconnect();
    };
  }, [filterSymbol]);

  const filteredArticles = articles.filter(art => 
    art.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    art.summary?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getSentimentColor = (sentiment) => {
    if (sentiment === 'positive') return 'text-neongreen bg-emerald-950/20 border-emerald-800/30';
    if (sentiment === 'negative') return 'text-neonred bg-rose-950/20 border-rose-800/30';
    return 'text-slate-400 bg-zinc-900 border-darkborder';
  };

  const getSentimentText = (score) => {
    if (score > 40) return { text: 'EXTREME GREED', color: 'text-neongreen', icon: Smile };
    if (score > 15) return { text: 'MILD OPTIMISM', color: 'text-neongreen', icon: Smile };
    if (score < -40) return { text: 'EXTREME FEAR', color: 'text-neonred', icon: AlertCircle };
    if (score < -15) return { text: 'MILD PANIC', color: 'text-neonred', icon: AlertCircle };
    return { text: 'NEUTRAL BALANCE', color: 'text-slate-400', icon: HelpCircle };
  };

  const sentimentStats = getSentimentText(sentimentIndex);
  const StatsIcon = sentimentStats.icon;

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Title Banner */}
      <div className="glass-panel p-6 border-l-4 border-neoncyan flex items-center justify-between shadow-[0_0_15px_rgba(0,242,254,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Globe className="text-neoncyan animate-pulse" />
            <span>AI News & Sentiment Aggregator</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Real-time crawling of global financial timelines with sentiment analysis scores from lexical processors.
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-[#0f1115] border border-darkborder px-3.5 py-2 rounded-xl text-xs font-mono">
          <Flame className="text-[#8A2BE2] animate-bounce shrink-0" size={14} />
          <span className="text-slate-400">WebSocket feed synchronized</span>
        </div>
      </div>

      {/* 2. Sentiment Dial Gauge Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sentiment Index Card (4 cols) */}
        <div className="lg:col-span-4 glass-panel p-6 flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6 text-left">
              Overall Fear & Greed Index
            </h4>

            {/* Gauge dial readout */}
            <div className={`w-32 h-32 rounded-full border-4 border-dashed flex flex-col items-center justify-center mx-auto my-4 ${sentimentStats.color}`}>
              <span className="text-3xl font-black font-mono leading-none">{sentimentIndex}</span>
              <span className="text-[8px] uppercase font-bold tracking-wider mt-2 font-mono">Sentiment Score</span>
            </div>

            <div className="flex items-center justify-center gap-2 mt-4 font-mono font-black uppercase text-xs">
              <StatsIcon size={16} className={sentimentStats.color} />
              <span className={sentimentStats.color}>{sentimentStats.text}</span>
            </div>
          </div>

          <div className="w-full bg-zinc-900 border border-darkborder p-3.5 rounded-xl mt-6 text-[10px] text-slate-500 font-light leading-normal text-left">
            Estimated index averages recent article titles sentiment scores. Scale runs from extreme fear (-100) to extreme greed (+100).
          </div>
        </div>

        {/* Timelines Workspace (8 cols) */}
        <div className="lg:col-span-8 glass-panel p-6 space-y-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-3 border-b border-darkborder">
            <h4 className="font-bold text-xs text-white uppercase tracking-wider">
              Financial News Timeline
            </h4>
            
            {/* Search input */}
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
              <input
                type="text"
                placeholder="Search headlines..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg pl-9 pr-4 py-2 outline-none transition-colors"
              />
            </div>
          </div>

          {/* Symbol Filter Marquee */}
          <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-darkborder/50">
            {TRACKED_SYMBOLS.map(sym => (
              <button
                key={sym}
                onClick={() => setFilterSymbol(sym)}
                className={`px-3 py-1 rounded-md text-[10px] uppercase font-bold border transition-colors shrink-0 ${
                  filterSymbol === sym
                    ? 'bg-neoncyan text-darkbg border-neoncyan'
                    : 'bg-zinc-800 border-darkborder text-slate-400 hover:text-white'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>

          {/* Articles list */}
          <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
            {loading ? (
              <div className="text-center py-20">
                <span className="text-slate-500 font-mono">Querying sentiment matrix...</span>
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="text-center py-20 text-slate-600 font-mono text-xs">
                <span>[No articles] Try resetting filters or search criteria.</span>
              </div>
            ) : (
              filteredArticles.map((art) => (
                <div key={art._id} className="p-4 bg-zinc-900/60 border border-darkborder rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-neoncyan/20 transition-all group">
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-bold text-slate-500 font-mono">{art.source}</span>
                      <span className="text-slate-600 font-mono text-[9px]">•</span>
                      <span className="text-[9px] uppercase text-slate-500 font-mono">
                        {new Date(art.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white group-hover:text-neoncyan transition-colors pr-4 leading-normal">
                      {art.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-light leading-relaxed">{art.summary}</p>
                  </div>
                  
                  <div className="flex items-center gap-3 self-start md:self-center shrink-0">
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded border ${getSentimentColor(art.sentiment)}`}>
                      {art.sentiment} ({art.sentimentScore >= 0 ? '+' : ''}{art.sentimentScore})
                    </span>
                    <a 
                      href={art.url || 'https://finance.yahoo.com'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 bg-zinc-800 text-slate-400 hover:text-white rounded-lg border border-darkborder hover:border-neoncyan/30 transition-colors"
                    >
                      <ArrowRight size={12} />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>

      </div>

    </div>
  );
};

export default News;
