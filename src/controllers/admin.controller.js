'use strict';

const nibssApi = require('../services/nibssApi.service');
const { success, error } = require('../utils/response');

/**
 * Admin endpoint to register this bank with NibssByPhoenix.
 * Call this once to get API credentials.
 * Protected with a simple admin secret in env.
 */
exports.registerBank = async (req, res, next) => {
  const adminSecret = req.headers['x-admin-secret'];
  if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
    return error(res, 'Invalid admin secret', 401);
  }

  try {
    const { email, bankName } = req.body;
    if (!email || !bankName) return error(res, 'email and bankName are required', 400);

    const result = await nibssApi.registerBank(email, bankName);
    return success(res, result, 'Bank registered with NibssByPhoenix. Check your email for credentials');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.healthCheck = (req, res) => {
  return success(res, {
    bank: process.env.BANK_NAME || 'PhoenixTrust Bank',
    bankCode: process.env.BANK_CODE || '999123',
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }, 'System operational');
};
