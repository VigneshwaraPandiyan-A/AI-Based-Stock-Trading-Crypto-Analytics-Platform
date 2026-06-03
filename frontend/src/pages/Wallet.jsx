import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet as WalletIcon, ShieldCheck, CreditCard, Sparkles, UserCheck, X, FileText, CheckCircle } from 'lucide-react';

const Wallet = () => {
  const { user, linkWeb3Wallet, upgradeSubscription, API } = useAuth();
  
  // Wallet state
  const [walletDetails, setWalletDetails] = useState({ address: '', balanceETH: 0 });
  const [loadingWallet, setLoadingWallet] = useState(false);

  // Upgrade Modal states
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState('');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('000');
  
  const [loadingPay, setLoadingPay] = useState(false);
  const [successPay, setSuccessPay] = useState('');
  
  // Invoices list
  const [invoices, setInvoices] = useState([]);

  const fetchWalletDetails = async () => {
    try {
      const { data } = await API.get('/wallet');
      setWalletDetails(data);
      
      const invRes = await API.get('/subscriptions/invoices');
      setInvoices(invRes.data);
    } catch (err) {
      console.error('Failed to load wallet assets:', err.message);
    }
  };

  useEffect(() => {
    fetchWalletDetails();
  }, [user]);

  const handleWalletLink = async () => {
    setLoadingWallet(true);
    const res = await linkWeb3Wallet();
    if (res.success) {
      fetchWalletDetails();
    }
    setLoadingWallet(false);
  };

  const handleUpgradeSubmit = async (e) => {
    e.preventDefault();
    setLoadingPay(true);
    setSuccessPay('');

    // Upgrade to Premium
    const res = await upgradeSubscription(checkoutPlan);
    
    setTimeout(() => {
      if (res.success) {
        setSuccessPay(`Payment transacted! Pro Trader access enabled.`);
        fetchWalletDetails();
        setTimeout(() => {
          setShowCheckout(false);
          setSuccessPay('');
        }, 1500);
      }
      setLoadingPay(false);
    }, 1800);
  };

  const isPremium = user?.role === 'premium' || user?.role === 'admin';
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <div className="p-6 space-y-6">
      
      {/* 1. Header Banner */}
      <div className="glass-panel p-6 border-l-4 border-neoncyan flex items-center justify-between shadow-[0_0_15px_rgba(0,242,254,0.05)]">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
            <WalletIcon className="text-neoncyan animate-pulse" />
            <span>Web3 Wallet & Subscription Hub</span>
          </h2>
          <p className="text-xs text-slate-400 font-light mt-1">
            Connect standard MetaMask identities, audit ETH assets holdings, and manage premium Pro billing credentials.
          </p>
        </div>
      </div>

      {/* 2. Main Wallet & Plans Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        
        {/* Wallet Metadata block (5 cols) */}
        <div className="lg:col-span-5 glass-panel p-6 flex flex-col justify-between min-h-[350px]">
          <div>
            <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6">
              Connected Web3 credentials
            </h4>

            {user?.walletAddress ? (
              <div className="space-y-6">
                
                {/* Linked Address card */}
                <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Active Wallet address</span>
                  <p className="text-xs font-mono font-bold text-neoncyan mt-1 truncate">
                    {user.walletAddress}
                  </p>
                </div>

                {/* Balance statistics */}
                <div className="grid grid-cols-2 gap-4 font-mono text-xs">
                  <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
                    <span className="text-[9px] uppercase font-bold text-slate-500 font-sans tracking-wider block">ETH Holding</span>
                    <span className="text-lg font-black block mt-1 text-white">{walletDetails.balanceETH} ETH</span>
                  </div>
                  <div className="bg-zinc-900/60 p-4 border border-darkborder rounded-xl">
                    <span className="text-[9px] uppercase font-bold text-slate-500 font-sans tracking-wider block">Chain network</span>
                    <span className="text-xs font-bold block mt-1 text-white uppercase">Ethereum Mainnet</span>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-10">
                <WalletIcon size={40} className="text-slate-600 mx-auto mb-4" />
                <p className="text-xs text-slate-400 max-w-xs mx-auto font-light leading-relaxed">
                  No Web3 wallet addresses connected to this profile. Link MetaMask passwordlessly to track tokens.
                </p>
                <button
                  onClick={handleWalletLink}
                  disabled={loadingWallet}
                  className="bg-zinc-800 hover:bg-zinc-700 text-slate-200 border border-darkborder hover:border-neoncyan/30 px-6 py-2.5 mt-5 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  {loadingWallet ? 'Connecting Node...' : 'Connect MetaMask Wallet'}
                </button>
              </div>
            )}
          </div>

          <div className="bg-zinc-900/40 border border-darkborder p-4 rounded-xl mt-6 flex gap-3 items-start">
            <ShieldCheck size={18} className="text-neongreen shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-500 leading-normal font-sans font-light">
              <span className="font-bold text-white block mb-0.5">Secure cryptography:</span>
              AI Trading Platform uses challenge-response signatures. We never receive or store your wallet private keys.
            </p>
          </div>
        </div>

        {/* Tier Plans selector (7 cols) */}
        <div className="lg:col-span-7 glass-panel p-6">
          <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-6">
            Premium Subscription Workspace
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Free Tier */}
            <div className={`p-5 rounded-xl border relative flex flex-col justify-between min-h-[220px] ${!isPremium ? 'border-neoncyan bg-zinc-900/30' : 'border-darkborder bg-zinc-950/20'}`}>
              <div>
                <div className="flex justify-between items-center">
                  <h5 className="font-black text-xs text-white uppercase tracking-wider">Free Tier</h5>
                  {!isPremium && <span className="text-[9px] bg-neoncyan text-darkbg font-bold px-2 py-0.5 rounded-full">ACTIVE</span>}
                </div>
                <h3 className="text-xl font-black text-white font-mono mt-2">$0 <span className="text-xs font-normal font-sans text-slate-500">/ month</span></h3>
                <ul className="text-[10px] text-slate-400 mt-4 space-y-1.5 list-disc pl-4 font-light">
                  <li>Live Stock & Crypto dashboard</li>
                  <li>Real-time indicator values</li>
                  <li>Manual paper trade execution</li>
                  <li>Collapsible visual sidebars</li>
                </ul>
              </div>
              <button
                disabled
                className="w-full bg-zinc-900 border border-darkborder text-slate-500 font-bold text-xs py-2 rounded-lg mt-5"
              >
                {!isPremium ? 'Currently Active' : 'Basic Tier'}
              </button>
            </div>

            {/* Pro Tier */}
            <div className={`p-5 rounded-xl border relative flex flex-col justify-between min-h-[220px] ${isPremium ? 'border-neonpurple bg-zinc-900/30 shadow-[0_0_15px_rgba(138,43,226,0.05)]' : 'border-darkborder hover:border-neonpurple/30 bg-zinc-950/20 transition-all'}`}>
              <div className="absolute -top-3 -right-2 bg-gradient-to-tr from-neoncyan to-neonpurple text-darkbg text-[8px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow shadow-neoncyan/15 animate-bounce">
                RECOMMENDED
              </div>
              <div>
                <div className="flex justify-between items-center">
                  <h5 className="font-black text-xs text-white uppercase tracking-wider">Pro Trader</h5>
                  {isPremium && <span className="text-[9px] bg-neonpurple text-white font-bold px-2 py-0.5 rounded-full">ACTIVE</span>}
                </div>
                <h3 className="text-xl font-black text-white font-mono mt-2">$29.99 <span className="text-xs font-normal font-sans text-slate-500">/ month</span></h3>
                <ul className="text-[10px] text-slate-400 mt-4 space-y-1.5 list-disc pl-4 font-light">
                  <li className="font-bold text-neoncyan">Unlocks TensorFlow.js Predictions</li>
                  <li className="font-bold text-neonpurple">Deploy Automated Trading Bots</li>
                  <li>Sharpe Ratio & Value-at-Risk exposure audits</li>
                  <li>Custom premium alert crossover feeds</li>
                </ul>
              </div>
              
              {isPremium ? (
                <button
                  onClick={() => {
                    setCheckoutPlan('free');
                    setShowCheckout(true);
                  }}
                  className="w-full bg-zinc-800 text-slate-300 font-bold border border-darkborder hover:bg-red-500/10 hover:text-neonred hover:border-red-500/30 text-xs py-2 rounded-lg mt-5 transition-colors"
                >
                  Downgrade Plan
                </button>
              ) : (
                <button
                  onClick={() => {
                    setCheckoutPlan('premium');
                    setShowCheckout(true);
                  }}
                  className="w-full bg-gradient-to-r from-neoncyan to-neonpurple text-darkbg font-bold text-xs py-2 rounded-lg mt-5 shadow-lg shadow-neoncyan/15 hover:scale-[1.02] transition-transform"
                >
                  Upgrade to Pro
                </button>
              )}
            </div>

          </div>
        </div>

      </div>

      {/* 3. Invoices logs Table */}
      <div className="glass-panel p-6">
        <h4 className="font-bold text-xs text-white uppercase tracking-wider pb-3 border-b border-darkborder mb-4">
          Invoice & Payment Billing logs
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-darkborder text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                <th className="pb-3">Reference Payment ID</th>
                <th className="pb-3">Subscribed Plan</th>
                <th className="pb-3">Charge Rate</th>
                <th className="pb-3">Start Date</th>
                <th className="pb-3">Renewal Date</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-darkborder font-medium font-mono">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-500 italic font-sans">No transacted billing records.</td>
                </tr>
              ) : (
                invoices.map(inv => (
                  <tr key={inv._id} className="text-slate-300 hover:bg-zinc-900/30 transition-colors">
                    <td className="py-3.5 font-mono">{inv.paymentId || 'N/A (Free)'}</td>
                    <td className="py-3.5 uppercase font-sans font-bold text-white">{inv.plan}</td>
                    <td className="py-3.5 font-mono">${inv.amount}</td>
                    <td className="py-3.5 font-mono">{new Date(inv.startDate).toLocaleDateString()}</td>
                    <td className="py-3.5 font-mono">{inv.endDate ? new Date(inv.endDate).toLocaleDateString() : 'Continuous'}</td>
                    <td className="py-3.5 text-right font-sans">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        inv.status === 'active' 
                          ? 'bg-emerald-950/20 text-neongreen border border-emerald-800/30' 
                          : 'bg-zinc-900 text-slate-500 border border-darkborder'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. STRIPE SANDBOX CHECKOUT OVERLAY DIALOG */}
      {showDropdown && (
        <div className="absolute inset-0 bg-darkbg/50 backdrop-blur-sm z-50 flex items-center justify-center">
          {/* Fallback frame */}
        </div>
      )}

      {showCheckout && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4 select-none">
          <div className="w-full max-w-sm bg-darkcard border border-darkborder p-6 shadow-2xl rounded-2xl relative animate-glow">
            
            <button 
              onClick={() => setShowCheckout(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="text-center pb-4 border-b border-darkborder mb-4">
              <CreditCard className="text-neoncyan mx-auto mb-2 animate-bounce" size={24} />
              <h4 className="font-extrabold text-sm text-white uppercase tracking-wider">
                {checkoutPlan === 'premium' ? 'Secure Sandbox Checkout' : 'Confirm Plan Downgrade'}
              </h4>
              <p className="text-slate-500 text-[10px] mt-1 font-mono">Simulating Stripe Checkout Integration</p>
            </div>

            {successPay ? (
              <div className="text-center py-10 space-y-4">
                <CheckCircle size={40} className="text-neongreen mx-auto animate-pulse" />
                <p className="text-xs font-semibold text-neongreen leading-relaxed">{successPay}</p>
              </div>
            ) : checkoutPlan === 'premium' ? (
              <form onSubmit={handleUpgradeSubmit} className="space-y-4">
                
                <div className="p-3 bg-zinc-900 rounded-lg border border-darkborder flex justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400">Total Charged Rate:</span>
                  <span className="text-white">$29.99 USD</span>
                </div>

                <div>
                  <label className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Card Number</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Expiry date</label>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">CVV Security</label>
                    <input
                      type="password"
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg px-3 py-2 outline-none font-mono mt-1"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingPay}
                  className="w-full bg-gradient-to-r from-neoncyan to-neonpurple text-darkbg hover:scale-[1.02] transition-transform font-bold text-xs py-2.5 rounded-lg mt-4 shadow-xl shadow-neoncyan/15 flex items-center justify-center disabled:opacity-50"
                >
                  {loadingPay ? 'Connecting Gateway...' : 'AUTHORISE SECURE PAYMENT'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed font-light text-center">
                  Are you sure you want to downgrade your account? Advanced neural forecasting and strategy bots will be locked immediately.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setShowCheckout(false)}
                    className="bg-zinc-800 hover:bg-zinc-700 border border-darkborder text-xs py-2 rounded-lg text-white font-bold"
                  >
                    Keep Pro
                  </button>
                  <button
                    onClick={handleUpgradeSubmit}
                    disabled={loadingPay}
                    className="bg-red-600 hover:bg-red-500 text-xs py-2 rounded-lg text-white font-bold transition-all disabled:opacity-50 animate-pulse"
                  >
                    {loadingPay ? 'Processing...' : 'Confirm Downgrade'}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default Wallet;
