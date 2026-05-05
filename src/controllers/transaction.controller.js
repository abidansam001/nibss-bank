'use strict';

const transactionService = require('../services/transaction.service');
const { success, error } = require('../utils/response');

exports.getHistory = (req, res, next) => {
  try {
    const { page, limit } = req.query;
    const result = transactionService.getHistory(req.customer.id, { page, limit });
    return success(res, result, 'Transaction history fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.getOne = (req, res, next) => {
  try {
    const tx = transactionService.getOne(req.customer.id, req.params.reference);
    return success(res, { transaction: tx }, 'Transaction detail fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};
