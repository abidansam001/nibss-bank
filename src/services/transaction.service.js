'use strict';

const TransactionModel = require('../models/transaction.model');
const AccountModel = require('../models/account.model');

class TransactionService {
  /**
   * Return paginated transaction history for the authenticated customer ONLY.
   * Strict data isolation: customerId is always sourced from the JWT, not query params.
   */
  getHistory(customerId, { page = 1, limit = 20 } = {}) {
    const account = AccountModel.findByCustomerId(customerId);
    if (!account) {
      const e = new Error('No bank account found');
      e.statusCode = 404;
      throw e;
    }

    const result = TransactionModel.findByCustomerId(customerId, { page: parseInt(page), limit: parseInt(limit) });
    return {
      account: {
        accountNumber: account.accountNumber,
        accountName: account.accountName,
      },
      transactions: result.items,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        pages: result.pages,
      },
    };
  }

  /**
   * Return a single transaction detail — only if it belongs to the customer.
   */
  getOne(customerId, reference) {
    const tx = TransactionModel.findByReference(reference);
    if (!tx) {
      const e = new Error('Transaction not found');
      e.statusCode = 404;
      throw e;
    }
    if (tx.customerId !== customerId) {
      const e = new Error('Access denied');
      e.statusCode = 403;
      throw e;
    }
    return tx;
  }
}

module.exports = new TransactionService();
