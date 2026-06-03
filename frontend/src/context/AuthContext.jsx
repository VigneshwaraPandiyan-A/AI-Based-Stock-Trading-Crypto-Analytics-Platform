import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { BrowserProvider } from 'ethers';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Setup Global Axios configuration
  const API = axios.create({
    baseURL: 'http://localhost:5000/api',
  });

  // Attach token interceptor
  API.interceptors.request.use((config) => {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }, (err) => Promise.reject(err));

  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await API.get('/auth/profile');
        setUser(data);
      } catch (err) {
        console.error('Session restore failed:', err.message);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [token]);

  const login = async (email, password) => {
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      setToken(data.token);
      localStorage.setItem('token', data.token);
      setUser({ _id: data._id, username: data.username, email: data.email, role: data.role });
      setLoading(false);
      return { success: true };
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Login failed. Please check credentials.';
      setError(msg);
      return { success: false, error: msg };
    }
  };

  const register = async (username, email, password) => {
    setError('');
    setLoading(true);
    try {
      const { data } = await axios.post('http://localhost:5000/api/auth/register', { username, email, password });  
      setLoading(false);
      return { success: true };
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Registration failed. Try again.';
      setError(msg);
      return { success: false, error: msg };
    }
  };

  const loginWithWeb3 = async () => {
    setError('');
    if (!window.ethereum) {
      const msg = 'MetaMask is not installed. Please install the browser extension.';
      setError(msg);
      return { success: false, error: msg };
    }

    try {
      // 1. Request wallet address
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const walletAddress = await signer.getAddress();

      // 2. Fetch security challenge nonce
      const { data: { nonce } } = await axios.get(`http://localhost:5000/api/auth/nonce/${walletAddress}`);

      // 3. Prompt user signature in browser
      const message = `Welcome to AI Trading Platform. Sign this message to authenticate: ${nonce}`;
      const signature = await signer.signMessage(message);

      // 4. Send signature to backend
      const { data } = await axios.post('http://localhost:5000/api/auth/web3', {
        walletAddress,
        signature
      });

      setToken(data.token);
      localStorage.setItem('token', data.token);
      setUser({
        _id: data._id,
        username: data.username,
        email: data.email,
        role: data.role,
        walletAddress: data.walletAddress
      });

      return { success: true };
    } catch (err) {
      const msg = err.message || 'Signature collection rejected by user.';
      setError(msg);
      return { success: false, error: msg };
    }
  };

  const linkWeb3Wallet = async () => {
    if (!window.ethereum) return { success: false, error: 'MetaMask missing' };
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      const { data } = await API.post('/wallet/link', { address });
      setUser(prev => ({ ...prev, walletAddress: data.wallet.address }));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || err.message };
    }
  };

  const upgradeSubscription = async (plan) => {
    try {
      const { data } = await API.post('/subscriptions/upgrade', { plan });
      setUser(prev => ({ ...prev, role: data.user.role, subscriptionStatus: data.user.subscriptionStatus }));
      return { success: true, subscription: data.subscription };
    } catch (err) {
      return { success: false, error: err.response?.data?.message || err.message };
    }
  };

  const logout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!token,
      loading,
      error,
      login,
      register,
      loginWithWeb3,
      linkWeb3Wallet,
      upgradeSubscription,
      logout,
      API
    }}>
      {children}
    </AuthContext.Provider>
  );
};
