import News from '../models/News.js';

// Pre-seeded lexicon dictionary for fast lightweight sentiment analysis
const LEXICON = {
  // Positive markers
  bullish: 0.6, bullishness: 0.7, surge: 0.8, surges: 0.8, profit: 0.5, profits: 0.5,
  jump: 0.4, jumps: 0.4, record: 0.5, breakout: 0.7, growth: 0.4, growing: 0.4,
  upgrade: 0.6, optimistic: 0.5, bullishly: 0.6, gain: 0.4, gains: 0.4, rally: 0.7,
  rallies: 0.7, high: 0.3, beat: 0.5, beats: 0.5, positive: 0.4, success: 0.5,
  
  // Negative markers
  bearish: -0.6, slump: -0.8, slumps: -0.8, crash: -0.9, crashes: -0.9, decline: -0.4,
  declines: -0.4, loss: -0.5, losses: -0.5, fall: -0.4, falls: -0.4, investigation: -0.6,
  scrutiny: -0.5, dump: -0.7, dumps: -0.7, correction: -0.4, downgrade: -0.6,
  pessimistic: -0.5, negative: -0.4, panic: -0.8, fear: -0.7, inflation: -0.3, lawsuit: -0.7
};

// Simple lexicon sentiment calculator
export const analyzeSentiment = (text) => {
  const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/);
  let totalScore = 0;
  let matches = 0;

  words.forEach(word => {
    if (LEXICON[word] !== undefined) {
      totalScore += LEXICON[word];
      matches++;
    }
  });

  const rawScore = matches === 0 ? 0 : totalScore / matches;
  const score = parseFloat(Math.min(1.0, Math.max(-1.0, rawScore)).toFixed(2));
  
  let sentiment = 'neutral';
  if (score > 0.25) sentiment = 'positive';
  else if (score < -0.25) sentiment = 'negative';

  return { score, sentiment };
};

// Seed headlines to rotate dynamically
const HEADLINE_TEMPLATES = [
  { text: 'Tesla Surges as Autonomous Driving Approval Nears', symbols: ['TSLA'], source: 'Bloomberg' },
  { text: 'Bitcoin Rallies Past Local Resistance Amid Heavy Spot Inflow', symbols: ['BTC'], source: 'CoinDesk' },
  { text: 'Apple Unveils Cutting Edge AI Features Boosting Sales Outlook', symbols: ['AAPL'], source: 'Reuters' },
  { text: 'NVIDIA Beats Earnings Estimates by Record Margin on Massive AI Chip Demand', symbols: ['NVDA'], source: 'Financial Times' },
  { text: 'Microsoft Announces Multi-Billion Dollar Upgrade to Azure Compute Infrastructure', symbols: ['MSFT'], source: 'WSJ' },
  { text: 'Ethereum Gas Fees Slump to Multi-Year Lows as Layer-2 Adoption Jumps', symbols: ['ETH'], source: 'Blockworks' },
  { text: 'Dogecoin Slumps as Regulatory Scrutiny on Meme Assets Intensifies', symbols: ['DOGE'], source: 'TechCrunch' },
  { text: 'Solana Outperforms Top Layer-1 Networks with Record High Volume Spikes', symbols: ['SOL'], source: 'CoinTelegraph' },
  { text: 'Amazon Net Profit Breakout Propels Stock to All-Time Highs', symbols: ['AMZN'], source: 'Reuters' },
  { text: 'NVIDIA Stock Correction Warnings Grow as Valuations Reach Extreme Heights', symbols: ['NVDA'], source: 'Bloomberg' },
  { text: 'Tesla Shares Slide Following Disappointing Delivery Numbers and Factory Upgrade Delays', symbols: ['TSLA'], source: 'WSJ' },
  { text: 'Regulatory Crackdown Fears Spark Bitcoin Sell-Off as Whales Dump Portfolios', symbols: ['BTC'], source: 'CoinDesk' }
];

// Initialize and generate dynamic news feed
export const initNewsFeed = async (io) => {
  console.log('News Aggregator Feed Initializing...');
  
  // Seed initial news if none exists
  try {
    const count = await News.countDocuments();
    if (count === 0) {
      console.log('Pre-seeding financial news timeline...');
      const seedNews = [];
      const now = new Date();
      
      for (let i = 0; i < HEADLINE_TEMPLATES.length; i++) {
        const item = HEADLINE_TEMPLATES[i];
        const { score, sentiment } = analyzeSentiment(item.text);
        
        seedNews.push({
          title: item.text,
          source: item.source,
          url: 'https://finance.yahoo.com',
          summary: `${item.text}. Market analysts express key interest in ${item.symbols.join(', ')} reaction.`,
          sentiment,
          sentimentScore: score,
          symbols: item.symbols,
          timestamp: new Date(now.getTime() - i * 15 * 60 * 1000) // spread out 15m intervals
        });
      }
      await News.insertMany(seedNews);
    }
  } catch (err) {
    console.error('Failed to pre-seed news database:', err.message);
  }

  // Periodic interval (every 45 seconds) to spawn a new headline and broadcast it
  setInterval(async () => {
    try {
      const template = HEADLINE_TEMPLATES[Math.floor(Math.random() * HEADLINE_TEMPLATES.length)];
      
      // Add slight price variability modifier to headline title to feel highly real-time
      const randomPct = (Math.random() * 5 + 1).toFixed(1);
      let title = template.text;
      if (title.includes('Surges')) title = title.replace('Surges', `Surges ${randomPct}%`);
      if (title.includes('Slumps')) title = title.replace('Slumps', `Slumps ${randomPct}%`);
      
      const { score, sentiment } = analyzeSentiment(title);
      
      const article = new News({
        title,
        source: template.source,
        url: 'https://finance.yahoo.com',
        summary: `Breaking financial developments reported for ${template.symbols.join(', ')}. Market volatility indexes are pricing in a sentiment shift.`,
        sentiment,
        sentimentScore: score,
        symbols: template.symbols,
        timestamp: new Date()
      });
      
      await article.save();
      
      // Broadcast live news alert via WebSockets
      if (io) {
        io.emit('new-article', article);
      }
    } catch (err) {
      console.error('Error generating dynamic news article:', err.message);
    }
  }, 45000);
};

// Calculate global market sentiment index (-100 to 100)
export const getMarketSentimentIndex = async () => {
  try {
    const recentNews = await News.find().sort({ timestamp: -1 }).limit(10);
    if (recentNews.length === 0) return 0;
    
    const sum = recentNews.reduce((acc, n) => acc + n.sentimentScore, 0);
    const avg = sum / recentNews.length;
    return Math.round(avg * 100); // Scale up to -100 to 100 range
  } catch (err) {
    console.error(err);
    return 0;
  }
};
