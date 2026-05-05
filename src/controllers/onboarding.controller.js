'use strict';

const onboardingService = require('../services/onboarding.service');
const { success, error } = require('../utils/response');

exports.verifyBvn = async (req, res, next) => {
  try {
    const result = await onboardingService.verifyBvn(req.customer.id, req.body.bvn);
    return success(res, result, result.message);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.verifyNin = async (req, res, next) => {
  try {
    const result = await onboardingService.verifyNin(req.customer.id, req.body.nin);
    return success(res, result, result.message);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

exports.getStatus = (req, res, next) => {
  try {
    const status = onboardingService.getStatus(req.customer.id);
    return success(res, status, 'Onboarding status fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};
