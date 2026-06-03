import express from 'express';
import { protect } from '../middlewares/auth.js';
import Subscription from '../models/Subscription.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

const router = express.Router();

// @desc    Get active user subscription log
// @route   GET /api/subscriptions/status
router.get('/status', protect, async (req, res, next) => {
  try {
    const activeSub = await Subscription.findOne({ user: req.user._id, status: 'active' }).sort({ createdAt: -1 });
    res.json(activeSub || { plan: 'free', status: 'inactive' });
  } catch (error) {
    next(error);
  }
});

// @desc    Simulate stripe checkout and upgrade account role
// @route   POST /api/subscriptions/upgrade
router.post('/upgrade', protect, async (req, res, next) => {
  const { plan } = req.body;
  if (!['free', 'premium'].includes(plan)) {
    return res.status(400).json({ message: 'Invalid subscription plan selection.' });
  }

  try {
    // 1. Toggle user role
    const user = await User.findById(req.user._id);
    user.role = plan === 'premium' ? 'premium' : 'free';
    user.subscriptionStatus = plan === 'premium' ? 'active' : 'inactive';
    await user.save();

    // 2. Clear old subscriptions
    await Subscription.updateMany({ user: req.user._id }, { status: 'inactive' });

    // 3. Create new subscription receipt
    const mockPaymentId = 'pay_sandbox_' + Math.random().toString(36).substring(2, 10);
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + 30); // 30-day billing cycle

    const sub = new Subscription({
      user: req.user._id,
      plan,
      status: plan === 'premium' ? 'active' : 'inactive',
      amount: plan === 'premium' ? 29.99 : 0, // $29.99 standard premium
      startDate,
      endDate: plan === 'premium' ? endDate : null,
      paymentId: plan === 'premium' ? mockPaymentId : ''
    });
    await sub.save();

    // 4. Create Notification
    const alert = new Notification({
      user: req.user._id,
      title: plan === 'premium' ? 'Welcome to Premium Pro!' : 'Downgraded to Free tier',
      message: plan === 'premium' 
        ? 'Your payment was transacted. You now have full access to high-fidelity TensorFlow.js forecasting targets.' 
        : 'Your account was downgraded. Premium indicators are locked.',
      type: 'system'
    });
    await alert.save();

    res.json({
      success: true,
      message: `Account successfully updated to ${plan}.`,
      user: {
        username: user.username,
        role: user.role,
        subscriptionStatus: user.subscriptionStatus
      },
      subscription: sub
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Fetch invoice history
// @route   GET /api/subscriptions/invoices
router.get('/invoices', protect, async (req, res, next) => {
  try {
    const list = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(list);
  } catch (error) {
    next(error);
  }
});

export default router;
