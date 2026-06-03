import FraudLog from '../models/FraudLog.js';
import Notification from '../models/Notification.js';

// Internal session tracker for rate checks
const userTradeTimestamps = {};

// 1. Audit and log suspicious logins
export const detectLoginAnomaly = async (userId, ipAddress, lastIpAddress) => {
  try {
    if (lastIpAddress && ipAddress !== lastIpAddress) {
      const details = `Suspicious login detected: IP address changed from ${lastIpAddress} to ${ipAddress} in a short time frame.`;
      
      const log = new FraudLog({
        user: userId,
        ipAddress,
        eventType: 'suspicious_login',
        details,
        severity: 'medium'
      });
      await log.save();
      
      // Save notification to warn user
      const alert = new Notification({
        user: userId,
        title: 'Security Alert: Suspicious Login',
        message: details,
        type: 'system'
      });
      await alert.save();
      
      return log;
    }
  } catch (err) {
    console.error('Fraud Analytics login check failed:', err.message);
  }
  return null;
};

// 2. Audit and check abnormal trading behavior (e.g. velocity, huge amount spikes)
export const checkTradeActivityAnomaly = async (userId, symbol, qty, cost, ipAddress = '127.0.0.1') => {
  try {
    const now = Date.now();
    const userTimestamps = userTradeTimestamps[userId] || [];
    
    // Cleanup timestamps older than 5 seconds
    const recentTrades = userTimestamps.filter(t => now - t < 5000);
    recentTrades.push(now);
    userTradeTimestamps[userId] = recentTrades;

    // Check trade velocity limit (e.g., more than 3 trades per 5 seconds is flagged as bot velocity anomaly)
    if (recentTrades.length > 3) {
      const details = `Abnormal bot velocity anomaly flagged: User executed ${recentTrades.length} paper trades within a 5-second interval.`;
      
      const log = new FraudLog({
        user: userId,
        ipAddress,
        eventType: 'bot_velocity_anomaly',
        details,
        severity: 'high'
      });
      await log.save();
      
      const alert = new Notification({
        user: userId,
        title: 'Security Alert: Bot Velocity Flagged',
        message: details,
        type: 'alert'
      });
      await alert.save();
      
      return { flagged: true, reason: 'bot_velocity_anomaly', log };
    }

    // Check transaction volume spike (e.g., cost greater than $500,000 virtual USD in a single order)
    if (cost > 500000) {
      const details = `Large volume transaction spike detected: Order for ${qty} ${symbol} valued at $${cost.toFixed(2)} exceeds normal limits.`;
      
      const log = new FraudLog({
        user: userId,
        ipAddress,
        eventType: 'large_volume_spike',
        details,
        severity: 'medium'
      });
      await log.save();
      
      const alert = new Notification({
        user: userId,
        title: 'Security Alert: Volume Spike',
        message: details,
        type: 'alert'
      });
      await alert.save();

      return { flagged: true, reason: 'large_volume_spike', log };
    }
  } catch (err) {
    console.error('Fraud Analytics trade activity check failed:', err.message);
  }
  return { flagged: false };
};
