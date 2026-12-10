const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const tokenMatch = authorization && authorization.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch || !tokenMatch[1].trim()) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token',
      data: null,
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(tokenMatch[1].trim(), process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token failed',
      data: null,
    });
  }

  if (typeof decoded === 'string' || !decoded.id) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, token failed',
      data: null,
    });
  }

  try {
    const user = await User.findById(decoded.id).select('-password');

    if (!user || user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed',
        data: null,
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed',
        data: null,
      });
    }

    return next(error);
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied',
      data: null,
    });
  }

  return next();
};

module.exports = { protect, authorize };
