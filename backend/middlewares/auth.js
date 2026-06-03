import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect standard REST routes
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header: Bearer <token>
      token = req.headers.authorization.split(' ')[1];
      
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkeyforaitradingplatform2026');
      
      // Get user from token
      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return res.status(401).json({ message: 'User not found in system databases. Access denied.' });
      }
      
      next();
    } catch (error) {
      console.error('JWT Token Verification Error:', error.message);
      res.status(401).json({ message: 'Not authorized, token verification failed.' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, missing auth token in headers.' });
  }
};

// Check user permissions based on roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role (${req.user ? req.user.role : 'Guest'}) is not authorized to access this premium content.`
      });
    }
    next();
  };
};
