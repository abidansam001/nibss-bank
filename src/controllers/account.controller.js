'use strict';

const accountService = require('../services/account.service');
const { success, created, error } = require('../utils/response');

exports.createAccount = async (req, res, next) => {
  try {
    const result = await accountService.createAccount(req.customer.id, req.body.accountType);
    return created(res, result, result.message);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.getAccount = (req, res, next) => {
  try {
    const account = accountService.getAccount(req.customer.id);
    return success(res, { account }, 'Account details fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.getBalance = async (req, res, next) => {
  try {
    const balance = await accountService.getBalance(req.customer.id);
    return success(res, balance, 'Balance fetched successfully');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};
