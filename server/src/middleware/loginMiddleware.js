// loginMiddleware.js

const maxFailedAttempts = 5; // maximum number of failed attempts allowed
const timeoutPeriod = 10000; // timeout period in milliseconds (10 seconds)

export let failedAttempts = {};

export const loginMiddleware = (req, res, next) => {
  const ip = req.connection.remoteAddress;
  
  // Check if there are too many failed attempts for this IP address
  if (failedAttempts[ip] && failedAttempts[ip].count >= maxFailedAttempts) {
    const lastFailedTime = failedAttempts[ip].timestamp;
    const elapsedTime = Date.now() - lastFailedTime;

    // Check if the elapsed time since the last failed attempt is less than the timeout period
    if (elapsedTime < timeoutPeriod) {
      const remainingTime = Math.ceil((timeoutPeriod - elapsedTime) / 1000);
      
      return res.status(429).json({
        message: `Too many failed attempts. Please try again after ${remainingTime} seconds.`,
      });
    } else {
      // Reset failed attempts for this IP address if the timeout period has expired
      failedAttempts[ip] = undefined;
    }
  }

  next();
}

export const recordFailedAttempt = (ip) => {
  if (!failedAttempts[ip]) {
    failedAttempts[ip] = {
      count: 1,
      timestamp: Date.now(),
    };
  } else {
    failedAttempts[ip].count++;
    failedAttempts[ip].timestamp = Date.now();
  }
}
