'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('../utils/database');

const COLLECTION = 'transactions';

const TxType = {
  DEBIT: 'debit',
  CREDIT: 'credit',
};

const TxCategory = {
  TRANSFER_INTRA: 'transfer_intra',
  TRANSFER_INTER: 'transfer_inter',
  INITIAL_FUNDING: 'initial_funding',
};

const TxStatus = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  REVERSED: 'reversed',
};

const TransactionModel = {
  TypeEnum: TxType,
  CategoryEnum: TxCategory,
  StatusEnum: TxStatus,

  create(data) {
    const tx = {
      id: uuidv4(),
      reference: data.reference || `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
      customerId: data.customerId,          // owner of this ledger entry
      accountId: data.accountId,
      accountNumber: data.accountNumber,
      type: data.type,                      // debit | credit
      category: data.category,
      amount: parseFloat(data.amount),
      balanceBefore: parseFloat(data.balanceBefore),
      balanceAfter: parseFloat(data.balanceAfter),
      currency: data.currency || 'NGN',
      narration: data.narration || '',
      counterpartyName: data.counterpartyName || null,
      counterpartyAccount: data.counterpartyAccount || null,
      counterpartyBank: data.counterpartyBank || null,
      nibssReference: data.nibssReference || null,
      status: data.status || TxStatus.PENDING,
      metadata: data.metadata || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return db.insert(COLLECTION, tx);
  },

  findByReference(reference) {
    return db.findOne(COLLECTION, (t) => t.reference === reference);
  },

  /**
   * Get transactions belonging ONLY to the given customerId (data isolation).
   */
  findByCustomerId(customerId, { page = 1, limit = 20 } = {}) {
    const all = db.findMany(COLLECTION, (t) => t.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = all.length;
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  },

  update(id, updates) {
    return db.update(COLLECTION, (t) => t.id === id, updates);
  },

  updateByReference(reference, updates) {
    return db.update(COLLECTION, (t) => t.reference === reference, updates);
  },
};

module.exports = TransactionModel;
