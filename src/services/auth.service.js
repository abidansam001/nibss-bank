'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const CustomerModel = require('../models/customer.model');
const logger = require('../utils/logger');

const SALT_ROUNDS = 12;

class AuthService {
  async register(data) {
    // Duplicate email check
    const existing = CustomerModel.findByEmail(data.email);
    if (existing) {
      const err = new Error('A customer with this email already exists');
      err.statusCode = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    const customer = CustomerModel.create({ ...data, passwordHash });

    logger.info('Customer registered', { customerId: customer.id, email: customer.email });
    return CustomerModel.toPublic(customer);
  }

  async login(email, password) {
    const customer = CustomerModel.findByEmail(email);
    if (!customer) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    const match = await bcrypt.compare(password, customer.passwordHash);
    if (!match) {
      const err = new Error('Invalid email or password');
      err.statusCode = 401;
      throw err;
    }

    if (customer.status === 'suspended') {
      const err = new Error('Account suspended. Contact support');
      err.statusCode = 403;
      throw err;
    }

    const token = this._signToken(customer);
    logger.info('Customer logged in', { customerId: customer.id });
    return { token, customer: CustomerModel.toPublic(customer) };
  }

  _signToken(customer) {
    return jwt.sign(
      { id: customer.id, email: customer.email },
      process.env.JWT_SECRET || 'changeme',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
  }
}

module.exports = new AuthService();
