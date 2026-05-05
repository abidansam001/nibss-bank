'use strict';

const authService = require('../services/auth.service');
const { success, created, error } = require('../utils/response');

exports.register = async (req, res, next) => {
  try {
    const customer = await authService.register(req.body);
    return created(res, { customer }, 'Registration successful. Please verify your BVN or NIN to continue');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { token, customer } = await authService.login(req.body.email, req.body.password);
    return success(res, { token, customer }, 'Login successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.me = (req, res) => {
  const CustomerModel = require('../models/customer.model');
  const AccountModel = require('../models/account.model');
  const customer = CustomerModel.toPublic(req.customer);
  const account = AccountModel.findByCustomerId(req.customer.id);
  return success(res, { customer, account }, 'Profile fetched');
};
