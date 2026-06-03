import express from 'express';
import { protect } from '../middlewares/auth.js';
import Wallet from '../models/Wallet.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

const router = express.Router();

// @desc    Get linked Web3 wallet details
// @route   GET /api/wallet
router.get('/', protect, async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    res.json(wallet || { address: '', balanceETH: 0 });
  } catch (error) {
    next(error);
  }
});

// @desc    Link or sync MetaMask wallet address
// @route   POST /api/wallet/link
router.post('/link', protect, async (req, res, next) => {
  const { address } = req.body;
  if (!address) {
    return res.status(400).json({ message: 'Missing wallet address parameter.' });
  }

  const walletAddress = address.toLowerCase();

  try {
    // 1. Link to user model
    const user = await User.findById(req.user._id);
    user.walletAddress = walletAddress;
    await user.save();

    // 2. Check or create wallet cache
    let wallet = await Wallet.findOne({ address: walletAddress });
    if (!wallet) {
      wallet = new Wallet({
        address: walletAddress,
        user: req.user._id,
        chainId: 1, // Ethereum Mainnet
        balanceETH: parseFloat((Math.random() * 5 + 0.5).toFixed(4)) // Mock random test balance 
      });
    } else {
      wallet.user = req.user._id;
      wallet.balanceETH = parseFloat((Math.random() * 5 + 0.5).toFixed(4));
      wallet.lastChecked = new Date();
    }
    await wallet.save();

    const alert = new Notification({
      user: req.user._id,
      title: 'Web3 Wallet Connected',
      message: `MetaMask address ${walletAddress.substring(0, 10)}... linked to profile successfully.`,
      type: 'system'
    });
    await alert.save();

    res.json({
      success: true,
      message: 'Wallet synced successfully.',
      wallet
    });
  } catch (error) {
    next(error);
  }
});

export default router;
