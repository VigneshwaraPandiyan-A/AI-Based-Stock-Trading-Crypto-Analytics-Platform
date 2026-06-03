import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, Wallet, ShieldCheck, HelpCircle } from 'lucide-react';

const Auth = ({ setCurrentPage }) => {
  const { login, register, loginWithWeb3, error: authError } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form Fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    if (isLogin) {
      const res = await login(email, password);
      if (res.success) {

  setSuccessMsg('Authentication successful!');

  setLoading(false);

  setCurrentPage('dashboard');

  return;
} else {
        setErrorMsg(res.error);
        setLoading(false);
      }
    } else {
      if (!username || !email || !password) {
        setErrorMsg('Please complete all form fields.');
        setLoading(false);
        return;
      }
      const res = await register(username, email, password);
      if (res.success) {

  setSuccessMsg("Registration complete! Please login.");

  setLoading(false);
  setIsLogin(true);

  setErrorMsg("");

  return;
} else {
        setErrorMsg(res.error);
        setLoading(false);
      }
    }
  };

  const handleWeb3Login = async () => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    
    const res = await loginWithWeb3();
    if (res.success) {

  setSuccessMsg('Cryptographic signature verified.');

  setLoading(false);

  setCurrentPage('dashboard');

  return;
} else {
      setErrorMsg(res.error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-darkbg text-slate-100 grid-bg relative overflow-hidden flex flex-col justify-center items-center px-4">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-neoncyan/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-neonpurple/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-darkcard/80 backdrop-blur-md border border-darkborder shadow-2xl rounded-2xl overflow-hidden p-8 animate-glow relative z-10">
        
        {/* Brand Banner */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center bg-gradient-to-tr from-neoncyan to-neonpurple w-12 h-12 rounded-xl font-bold text-darkbg text-2xl shadow-xl shadow-neoncyan/15 mb-4">
            Ω
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {isLogin ? 'Sign In to Trading Platform' : 'Create Trading Account'}
          </h2>
          <p className="text-slate-400 text-xs mt-1 font-light">
            {isLogin ? 'Enter credentials or link Web3 address.' : 'Sign up to launch simulated automated bots.'}
          </p>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/30 text-neonred text-xs px-4 py-3 rounded-lg flex items-center gap-2 mb-6">
            <ShieldCheck size={16} className="shrink-0" />
            <span className="font-medium leading-relaxed">{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-neongreen text-xs px-4 py-3 rounded-lg flex items-center gap-2 mb-6 animate-pulse">
            <ShieldCheck size={16} className="shrink-0" />
            <span className="font-semibold leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          
          {!isLogin && (
            <div className="relative">
              <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Username</label>
              <div className="relative mt-1">
                <User className="absolute left-3 top-3 text-slate-500" size={16} />
                <input
                  type="text"
                  required
                  placeholder="e.g. trader_elon"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg pl-10 pr-4 py-3 outline-none transition-colors"
                />
              </div>
            </div>
          )}

          <div className="relative">
            <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Email Address</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-3 text-slate-500" size={16} />
              <input
                type="email"
                required
                placeholder="e.g. user@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg pl-10 pr-4 py-3 outline-none transition-colors"
              />
            </div>
          </div>

          <div className="relative">
            <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-3 text-slate-500" size={16} />
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-900 border border-darkborder focus:border-neoncyan text-xs text-white rounded-lg pl-10 pr-4 py-3 outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-neoncyan to-neonpurple text-darkbg hover:scale-[1.02] font-bold text-xs py-3 rounded-lg transition-transform mt-6 shadow-xl shadow-neoncyan/15 flex items-center justify-center disabled:opacity-50"
          >
            {loading ? 'Processing Cryptography...' : isLogin ? 'SIGN IN' : 'REGISTER ACCOUNT'}
          </button>
        </form>

        {/* Separator */}
        <div className="flex items-center my-6">
          <div className="grow h-px bg-darkborder"></div>
          <span className="text-[10px] text-slate-500 uppercase px-3 font-mono">Or connect with web3</span>
          <div className="grow h-px bg-darkborder"></div>
        </div>

        {/* Web3 MetaMask Button */}
        <button
          onClick={handleWeb3Login}
          disabled={loading}
          className="w-full bg-zinc-900 hover:bg-zinc-800 text-slate-200 border border-darkborder hover:border-neoncyan/30 text-xs font-bold py-3.5 rounded-lg flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
        >
          <Wallet size={16} className="text-neoncyan" />
          <span>MetaMask Sign-In</span>
        </button>

        {/* Toggle Form Mode Link */}
        <div className="text-center mt-6">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="text-xs text-slate-400 hover:text-neoncyan hover:underline"
          >
            {isLogin ? "Don't have an account? Register here" : 'Already registered? Login here'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default Auth;
