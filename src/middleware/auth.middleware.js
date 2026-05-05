'use strict';

const jwt = require('jsonwebtoken');
const CustomerModel = require('../models/customer.model');
const { unauthorized, forbidden } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Protect routes: validates Bearer JWT and attaches req.customer.
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Authorization header missing or malformed');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'changeme');
    const customer = CustomerModel.findById(decoded.id);
    if (!customer) return unauthorized(res, 'Customer account not found');
    if (customer.status === 'suspended') return forbidden(res, 'Account suspended');

    req.customer = customer;
    next();
  } catch (err) {
    logger.warn('JWT verification failed', { error: err.message });
    if (err.name === 'TokenExpiredError') return unauthorized(res, 'Token has expired');
    return unauthorized(res, 'Invalid token');
  }
};

/**
 * Ensure customer is verified before accessing protected banking routes.
 */
const requireVerified = (req, res, next) => {
  const { status } = req.customer;
  if (status === 'pending') {
    return forbidden(res, 'Please complete BVN/NIN verification before proceeding');
  }
  next();
};

/**
 * Ensure customer has an account.
 */
const requireAccount = (req, res, next) => {
  const AccountModel = require('../models/account.model');
  const account = AccountModel.findByCustomerId(req.customer.id);
  if (!account) {
    return forbidden(res, 'No bank account found. Please create an account first');
  }
  req.account = account;
  next();
};

module.exports = { authenticate, requireVerified, requireAccount };
