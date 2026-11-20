const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  // 1. Dukungan Kunci Internal Service (untuk tool calling antar-service seperti Gen AI)
  const serviceKey = req.headers['x-service-key'];
  if (serviceKey && process.env.INTERNAL_SERVICE_KEY && serviceKey === process.env.INTERNAL_SERVICE_KEY) {
    req.user = {
      id: '00000000-0000-0000-0000-000000000000',
      username: 'system.service',
      role: 'OWNER',
      isService: true,
    };
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Akses ditolak, token tidak ditemukan' },
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key_default');
    req.user = decoded; 
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Token tidak valid atau sudah kadaluwarsa' },
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki hak akses untuk fitur ini' },
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };