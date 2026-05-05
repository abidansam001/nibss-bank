'use strict';

const AccountModel = require('../models/account.model');
const CustomerModel = require('../models/customer.model');
const TransactionModel = require('../models/transaction.model');
const { generateAccountNumber } = require('../utils/accountUtils');
const nibssApi = require('./nibssApi.service');
const logger = require('../utils/logger');

class AccountService {
  /**
   * Create a bank account for a verified customer.
   * Rules:
   *  - Customer must be verified (status: 'verified')
   *  - One account per customer max
   *  - Account is pre-funded with ₦15,000
   */
  async createAccount(customerId, accountType = 'savings') {
    const customer = CustomerModel.findById(customerId);
    if (!customer) throw this._notFound('Customer not found');

    if (customer.status === 'pending') {
      throw this._forbidden('Complete BVN/NIN verification before creating an account');
    }

    if (AccountModel.hasAccount(customerId)) {
      throw this._conflict('Customer already has a bank account. Only one account allowed');
    }

    const accountNumber = generateAccountNumber();
    const accountName = `${customer.firstName} ${customer.lastName}`.toUpperCase();
    const INITIAL_FUNDING = parseFloat(process.env.INITIAL_ACCOUNT_FUNDING || '15000');

    const account = AccountModel.create({
      customerId,
      accountNumber,
      accountName,
      accountType,
      nibssAccountRef: null,
    });

    // Record the initial funding credit transaction
    TransactionModel.create({
      reference: `INIT-${account.id}`,
      customerId,
      accountId: account.id,
      accountNumber: account.accountNumber,
      type: TransactionModel.TypeEnum.CREDIT,
      category: TransactionModel.CategoryEnum.INITIAL_FUNDING,
      amount: INITIAL_FUNDING,
      balanceBefore: 0,
      balanceAfter: INITIAL_FUNDING,
      narration: 'Account opening credit - Initial funding',
      counterpartyName: `${process.env.BANK_NAME || 'PhoenixTrust Bank'} Treasury`,
      status: TransactionModel.StatusEnum.SUCCESS,
    });

    // Mark customer as fully onboarded
    CustomerModel.update(customerId, { status: CustomerModel.StatusEnum.ONBOARDED });

    logger.info('Account created', { customerId, accountNumber, accountType });

    return {
      account: AccountModel.toPublic(account),
      message: `Account created successfully. Pre-funded with ₦${INITIAL_FUNDING.toLocaleString()}`,
    };
  }

  /**
   * Get account balance.
   * Optionally syncs with NIBSS for live balance (graceful fallback to local).
   */
  async getBalance(customerId) {
    const account = AccountModel.findByCustomerId(customerId);
    if (!account) throw this._notFound('No account found for this customer');
    if (account.status !== 'active') throw this._forbidden('Account is not active');

    let liveBalance = null;
    try {
      const nibssRes = await nibssApi.getAccountBalance(account.accountNumber);
      const data = nibssRes.data || nibssRes;
      liveBalance = data.balance ?? data.availableBalance ?? null;

      // Sync local balance if different
      if (liveBalance !== null && liveBalance !== account.balance) {
        AccountModel.updateBalance(account.id, liveBalance);
        account.balance = liveBalance;
      }
    } catch (err) {
      logger.warn('NIBSS balance sync failed, using local balance', {
        accountNumber: account.accountNumber,
        error: err.message,
      });
    }

    return {
      accountNumber: account.accountNumber,
      accountName: account.accountName,
      accountType: account.accountType,
      currency: account.currency,
      balance: account.balance,
      bankName: account.bankName,
    };
  }

  /**
   * Get account details for the authenticated customer.
   */
  getAccount(customerId) {
    const account = AccountModel.findByCustomerId(customerId);
    if (!account) throw this._notFound('No account found');
    return AccountModel.toPublic(account);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  _notFound(msg) { const e = new Error(msg); e.statusCode = 404; return e; }
  _forbidden(msg) { const e = new Error(msg); e.statusCode = 403; return e; }
  _conflict(msg) { const e = new Error(msg); e.statusCode = 409; return e; }
}

module.exports = new AccountService();
