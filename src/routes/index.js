'use strict';

const router = require('express').Router();
const rateLimit = require('express-rate-limit');

const { authenticate, requireVerified, requireAccount } = require('../middleware/auth.middleware');
const { validate, schemas } = require('../middleware/validate.middleware');

const authCtrl = require('../controllers/auth.controller');
const onboardingCtrl = require('../controllers/onboarding.controller');
const accountCtrl = require('../controllers/account.controller');
const transferCtrl = require('../controllers/transfer.controller');
const txCtrl = require('../controllers/transaction.controller');
const adminCtrl = require('../controllers/admin.controller');

// ── Rate limiters ──────────────────────────────────────────────────────────────
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts' });
const transferLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, message: 'Too many transfer requests' });

// ── Health / Admin ─────────────────────────────────────────────────────────────
router.get('/health', adminCtrl.healthCheck);
router.post('/admin/register-bank', adminCtrl.registerBank);

// ── Auth ───────────────────────────────────────────────────────────────────────
router.post('/auth/register', validate(schemas.register), authCtrl.register);
router.post('/auth/login', loginLimiter, validate(schemas.login), authCtrl.login);
router.get('/auth/me', authenticate, authCtrl.me);

// ── Onboarding / KYC ──────────────────────────────────────────────────────────
router.get('/onboarding/status', authenticate, onboardingCtrl.getStatus);
router.post('/onboarding/verify-bvn', authenticate, validate(schemas.verifyBvn), onboardingCtrl.verifyBvn);
router.post('/onboarding/verify-nin', authenticate, validate(schemas.verifyNin), onboardingCtrl.verifyNin);

// ── Account ────────────────────────────────────────────────────────────────────
router.post('/accounts', authenticate, requireVerified, validate(schemas.createAccount), accountCtrl.createAccount);
router.get('/accounts/me', authenticate, requireAccount, accountCtrl.getAccount);
router.get('/accounts/balance', authenticate, requireAccount, accountCtrl.getBalance);

// ── Transfers ──────────────────────────────────────────────────────────────────
router.get('/transfers/name-enquiry', authenticate, requireAccount, validate(schemas.nameEnquiry, 'query'), transferCtrl.nameEnquiry);
router.post('/transfers/intra', authenticate, requireAccount, transferLimiter, validate(schemas.intraBankTransfer), transferCtrl.intraBankTransfer);
router.post('/transfers/inter', authenticate, requireAccount, transferLimiter, validate(schemas.interBankTransfer), transferCtrl.interBankTransfer);
router.get('/transfers/status/:reference', authenticate, requireAccount, transferCtrl.getTransactionStatus);

// ── Transaction History ────────────────────────────────────────────────────────
router.get('/transactions', authenticate, requireAccount, validate(schemas.pagination, 'query'), txCtrl.getHistory);
router.get('/transactions/:reference', authenticate, requireAccount, txCtrl.getOne);

module.exports = router;
