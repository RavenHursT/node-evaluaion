const RATE_LIMIT_LIMIT_HEADERNAME = 'x-ratelimit-limit';
const RATE_LIMIT_REMAINING_HEADERNAME = 'x-ratelimit-remaining';
const RATE_LIMIT_RESET_HEADERNAME = 'x-ratelimit-reset';

class RateLimiterMiddleware {
  constructor(options) {
    this.rateLimitStore = new Map();
    this.options = options;
  }

  middleware() {
    return (req, res, next) => {
      const  {
        maxRequests,
        timeWindow
      } = this.options
      const { ip } = req;
      const currentRateInfo = this.rateLimitStore.get(ip) || {
        firstRequestTime: Date.now(),
        requestCount: 1
      }

      const resetTime = timeWindow + currentRateInfo.firstRequestTime
      const isPastResetTime = Date.now() > resetTime
      const currentRemaining = maxRequests - currentRateInfo.requestCount

      const rateInfoUpdate = {
        ...currentRateInfo,
        ...(isPastResetTime ? {
          firstRequestTime: Date.now(),
          requestCount: 1
        } : {
          requestCount: currentRateInfo.requestCount + 1
        })
      }
      const updateRemaining = maxRequests - rateInfoUpdate.requestCount

      this.rateLimitStore.set(
        ip,
        rateInfoUpdate
      );


      res.setHeader(RATE_LIMIT_LIMIT_HEADERNAME, maxRequests);
      const shouldblock = currentRemaining < 0 && updateRemaining < 0
      if (shouldblock) {
        res.setHeader(RATE_LIMIT_REMAINING_HEADERNAME, 0)
        return res.status(429).send({message: 'You have exceeded the rate limit. Please try again later.'});
      } else {
        res.setHeader(RATE_LIMIT_REMAINING_HEADERNAME, updateRemaining);
      }
      res.setHeader(RATE_LIMIT_RESET_HEADERNAME, resetTime)
      next();
    };
  }

  reset() {
    console.log('Resetting rate limit store')
    this.rateLimitStore.clear();
  }
}

module.exports = RateLimiterMiddleware;
