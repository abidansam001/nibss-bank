'use strict';

const transferService = require('../services/transfer.service');
const { success, error } = require('../utils/response');

exports.nameEnquiry = async (req, res, next) => {
  try {
    const { accountNumber, bankCode } = req.query;
    const result = await transferService.nameEnquiry(accountNumber, bankCode);
    return success(res, result, 'Name enquiry successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.intraBankTransfer = async (req, res, next) => {
  try {
    const result = await transferService.intraBankTransfer(req.customer.id, req.body);
    return success(res, result, 'Transfer successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.interBankTransfer = async (req, res, next) => {
  try {
    const result = await transferService.interBankTransfer(req.customer.id, req.body);
    return success(res, result, 'Transfer successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.getTransactionStatus = async (req, res, next) => {
  try {
    const { reference } = req.params;
    const result = await transferService.getTransactionStatus(req.customer.id, reference);
    return success(res, result, 'Transaction status fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};
