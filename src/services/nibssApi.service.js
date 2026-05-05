

'use strict';

const axios = require('axios');
const logger = require('../utils/logger');

const BASE_URL = process.env.NIBSS_BASE_URL || 'https://nibssbyphoenix.onrender.com';

class NibssApiService {
  constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' },
    });

    // Auth token cache
    this._token = null;
    this._tokenExpiry = null;

    this.client.interceptors.request.use((config) => {
      logger.info('NIBSS API Request', {
        method: config.method?.toUpperCase(),
        url: config.url,
      });
      return config;
    });

    this.client.interceptors.response.use(
      (res) => {
        logger.info('NIBSS API Response', { status: res.status, url: res.config.url });
        return res;
      },
      (err) => {
        logger.error('NIBSS API Error', {
          url: err.config?.url,
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
        });
        return Promise.reject(err);
      }
    );
  }

  // ── Auth token ─────────────────────────────────────────────────────────────
  // POST /api/auth/token  →  get JWT for subsequent requests

  async _getToken() {
    // Return cached token if still valid (with 60s buffer)
    if (this._token && this._tokenExpiry && Date.now() < this._tokenExpiry - 60000) {
      return this._token;
    }

    const res = await this.client.post('/api/auth/token', {
      apiKey: process.env.NIBSS_API_KEY,
      apiSecret: process.env.NIBSS_API_SECRET,
    });

    const data = res.data?.data || res.data;
    this._token = data.token || data.accessToken || data.jwt;
    const expiresIn = data.expiresIn || 3600;
    this._tokenExpiry = Date.now() + expiresIn * 1000;

    logger.info('NIBSS auth token refreshed');
    return this._token;
  }

  async _authHeaders() {
    const token = await this._getToken();
    return { Authorization: `Bearer ${token}` };
  }

  // ── Bank Onboarding ────────────────────────────────────────────────────────
  // POST /api/fintech/onboard

  async registerBank(email, bankName) {
    const res = await this.client.post('/api/fintech/onboard', {
      email,
      bankName,
      name: bankName,
      companyName: bankName,
    });
    return res.data;
  }

  // ── BVN ────────────────────────────────────────────────────────────────────

  /**
   * Insert a test BVN record into the sandbox.
   * POST /api/insertBvn
   */
  async insertBvn(payload) {
    const headers = await this._authHeaders();
    const res = await this.client.post('/api/insertBvn', payload, { headers });
    return res.data;
  }

  /**
   * Validate a customer's BVN.
   * POST /api/validateBvn
   */
  async verifyBvn(bvn) {
    const headers = await this._authHeaders();
    const res = await this.client.post('/api/validateBvn', { bvn }, { headers });
    return res.data;
  }

  // ── NIN ────────────────────────────────────────────────────────────────────

  /**
   * Insert a test NIN record into the sandbox.
   * POST /api/insertNin
   */
  async insertNin(payload) {
    const headers = await this._authHeaders();
    const res = await this.client.post('/api/insertNin', payload, { headers });
    return res.data;
  }

  /**
   * Validate a customer's NIN.
   * POST /api/validateNin
   */
  async verifyNin(nin) {
    const headers = await this._authHeaders();
    const res = await this.client.post('/api/validateNin', { nin }, { headers });
    return res.data;
  }

  // ── Account ────────────────────────────────────────────────────────────────

  /**
   * Create account on NIBSS side using KYC data.
   * POST /api/account/create
   */
  async createAccount(payload) {
    const headers = await this._authHeaders();
    const res = await this.client.post('/api/account/create', payload, { headers });
    return res.data;
  }

  /**
   * Name enquiry — GET /api/account/name-enquiry/:accountNumber
   */
  async nameEnquiry(accountNumber) {
    const headers = await this._authHeaders();
    const res = await this.client.get(`/api/account/name-enquiry/${accountNumber}`, { headers });
    return res.data;
  }

  /**
   * Get account balance — GET /api/account/balance/:accountNumber
   */
  async getAccountBalance(accountNumber) {
    const headers = await this._authHeaders();
    const res = await this.client.get(`/api/account/balance/${accountNumber}`, { headers });
    return res.data;
  }

  /**
   * Get all accounts for this fintech — GET /api/accounts
   */
  async getAllAccounts() {
    const headers = await this._authHeaders();
    const res = await this.client.get('/api/accounts', { headers });
    return res.data;
  }

  // ── Transfers ──────────────────────────────────────────────────────────────

  /**
   * Transfer funds (intra + inter both use POST /api/transfer).
   * bankCode is optional — omit for intra-bank.
   */
  async transfer({ fromAccount, toAccount, toBankCode, amount, narration, reference }) {
    const headers = await this._authHeaders();
    const body = {
      fromAccount,
      toAccount,
      amount,
      narration: narration || 'Transfer',
      reference,
    };
    if (toBankCode) body.bankCode = toBankCode;

    const res = await this.client.post('/api/transfer', body, { headers });
    return res.data;
  }

  // Convenience wrappers kept for backward compat with transfer.service.js
  async intraBankTransfer(params) { return this.transfer(params); }
  async interBankTransfer(params) { return this.transfer(params); }

  // ── Transaction ────────────────────────────────────────────────────────────

  /**
   * Get transaction by reference — GET /api/transaction/:ref
   */
  async getTransactionStatus(reference) {
    const headers = await this._authHeaders();
    const res = await this.client.get(`/api/transaction/${reference}`, { headers });
    return res.data;
  }
}

module.exports = new NibssApiService();

