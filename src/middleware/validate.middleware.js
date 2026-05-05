'use strict';

const Joi = require('joi');
const { error: errRes } = require('../utils/response');

const validate = (schema, property = 'body') => (req, res, next) => {
  const { error } = schema.validate(req[property], { abortEarly: false, stripUnknown: true });
  if (error) {
    const errors = error.details.map((d) => d.message.replace(/"/g, "'"));
    return errRes(res, 'Validation failed', 422, errors);
  }
  next();
};

// ── Schemas ────────────────────────────────────────────────────────────────────

const schemas = {
  register: Joi.object({
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^[0-9+]{10,15}$/).required().messages({
      'string.pattern.base': "'phone' must be a valid phone number",
    }),
    dateOfBirth: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({ 'string.pattern.base': "'dateOfBirth' must be in YYYY-MM-DD format" }),
    address: Joi.string().max(200).optional(),
    password: Joi.string().min(8).required(),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  verifyBvn: Joi.object({
    bvn: Joi.string().length(11).pattern(/^\d+$/).required().messages({
      'string.length': "'bvn' must be exactly 11 digits",
      'string.pattern.base': "'bvn' must contain only digits",
    }),
  }),

  verifyNin: Joi.object({
    nin: Joi.string().length(11).pattern(/^\d+$/).required().messages({
      'string.length': "'nin' must be exactly 11 digits",
      'string.pattern.base': "'nin' must contain only digits",
    }),
  }),

  createAccount: Joi.object({
    accountType: Joi.string().valid('savings', 'current').default('savings'),
  }),

  nameEnquiry: Joi.object({
    accountNumber: Joi.string().min(10).max(10).required(),
    bankCode: Joi.string().min(3).max(10).required(),
  }),

  intraBankTransfer: Joi.object({
    toAccountNumber: Joi.string().min(10).max(10).required(),
    amount: Joi.number().positive().min(1).max(10000000).required(),
    narration: Joi.string().max(200).optional().default('Transfer'),
  }),

  interBankTransfer: Joi.object({
    toAccountNumber: Joi.string().min(10).max(10).required(),
    toBankCode: Joi.string().min(3).max(10).required(),
    amount: Joi.number().positive().min(1).max(10000000).required(),
    narration: Joi.string().max(200).optional().default('Transfer'),
  }),

  txStatusQuery: Joi.object({
    reference: Joi.string().required(),
  }),

  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

module.exports = { validate, schemas };
