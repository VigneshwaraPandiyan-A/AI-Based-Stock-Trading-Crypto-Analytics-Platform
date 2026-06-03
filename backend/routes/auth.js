import express from 'express';
import jwt from 'jsonwebtoken';
import { ethers } from 'ethers';
import User from '../models/User.js';
import Portfolio from '../models/Portfolio.js';
import { protect } from '../middlewares/auth.js';
import { detectLoginAnomaly } from '../services/fraudAnalytics.js';

const router = express.Router();

// Generate JWT token helper
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkeyforaitradingplatform2026', {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
router.post('/register', async (req, res, next) => {
  const { username, email, password } = req.body;

  try {
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email or username already exists.' });
    }

    const user = await User.create({
      username,
      email,
      password, // hashed in mongoose pre-save hook
    });

    // Initialize an empty virtual trading portfolio for the new user
    const portfolio = new Portfolio({
      user: user._id,
      assets: [],
      cashBalance: 100000 // $100k virtual starting funds
    });
    await portfolio.save();

    res.status(201).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
router.post('/login', async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      // Log login activity and check for IP anomaly
      const userIp = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
      // Mock tracking IP change
      await detectLoginAnomaly(user._id, userIp, '192.168.1.100'); 

      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password.' });
    }
  } catch (error) {
    next(error);
  }
});

// @desc    Fetch Web3 Login Nonce challenge
// @route   GET /api/auth/nonce/:walletAddress
router.get('/nonce/:walletAddress', async (req, res, next) => {
  let address = req.params.walletAddress;
  if (!address) {
    return res.status(400).json({ message: 'Missing wallet address parameter.' });
  }
  address = address.toLowerCase();

  try {
    // Find user or auto-create empty one for Web3 registration
    let user = await User.findOne({ walletAddress: address });
    if (!user) {
      const shortAddr = address.substring(0, 8);
      user = new User({
        username: `trader_${shortAddr}`,
        email: `${shortAddr}@ethereum.net`,
        password: Math.random().toString(36).substring(2, 15), // randomized dummy password
        walletAddress: address
      });
      await user.save();
      
      // Init portfolio
      const portfolio = new Portfolio({ user: user._id, assets: [], cashBalance: 100000 });
      await portfolio.save();
    } else {
      // Regenerate nonce for existing users to keep it unique
      user.nonce = Math.floor(Math.random() * 1000000).toString();
      await user.save();
    }

    res.json({ nonce: user.nonce });
  } catch (error) {
    next(error);
  }
});

// @desc    Verify signature and authenticate wallet
// @route   POST /api/auth/web3
router.post('/web3', async (req, res, next) => {
  const { walletAddress, signature } = req.body;
  if (!walletAddress || !signature) {
    return res.status(400).json({ message: 'Wallet address and signature are required.' });
  }

  const address = walletAddress.toLowerCase();

  try {
    const user = await User.findOne({ walletAddress: address });
    if (!user) {
      return res.status(404).json({ message: 'User not registered under this address.' });
    }

    // Reconstruct signed message
    const msg = `Welcome to AI Trading Platform. Sign this message to authenticate: ${user.nonce}`;
    
    // Crypto recover signature address
    const recoveredAddress = ethers.verifyMessage(msg, signature);
    
    if (recoveredAddress.toLowerCase() === address) {
      // Authenticated! Refresh nonce for next time
      user.nonce = Math.floor(Math.random() * 1000000).toString();
      await user.save();

      // Log suspicious login check
      const userIp = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
      await detectLoginAnomaly(user._id, userIp, '127.0.0.1');

      res.json({
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Cryptographic signature verification failed.' });
    }
  } catch (error) {
    next(error);
  }
});

// @desc    Get current user profile
// @route   GET /api/auth/profile
router.get('/profile', protect, async (req, res) => {
  res.json(req.user);
});

export default router;
