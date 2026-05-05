'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('../utils/database');

const COLLECTION = 'accounts';

const AccountType = { SAVINGS: 'savings', CURRENT: 'current' };
const AccountStatus = { ACTIVE: 'active', FROZEN: 'frozen', CLOSED: 'closed' };

const AccountModel = {
  TypeEnum: AccountType,
  StatusEnum: AccountStatus,

  create(data) {
    const INITIAL_FUNDING = parseFloat(process.env.INITIAL_ACCOUNT_FUNDING || '15000');
    const account = {
      id: uuidv4(),
      customerId: data.customerId,
      accountNumber: data.accountNumber,
      accountName: data.accountName,
      accountType: data.accountType || AccountType.SAVINGS,
      balance: INITIAL_FUNDING,
      currency: 'NGN',
      bankCode: process.env.BANK_CODE || '999123',
      bankName: process.env.BANK_NAME || 'PhoenixTrust Bank',
      status: AccountStatus.ACTIVE,
      nibssAccountRef: data.nibssAccountRef || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return db.insert(COLLECTION, account);
  },

  findById(id) {
    return db.findOne(COLLECTION, (a) => a.id === id);
  },

  findByAccountNumber(accountNumber) {
    return db.findOne(COLLECTION, (a) => a.accountNumber === accountNumber);
  },

  findByCustomerId(customerId) {
    return db.findOne(COLLECTION, (a) => a.customerId === customerId);
  },

  hasAccount(customerId) {
    return !!db.findOne(COLLECTION, (a) => a.customerId === customerId);
  },

  updateBalance(id, newBalance) {
    return db.update(COLLECTION, (a) => a.id === id, { balance: newBalance });
  },

  update(id, updates) {
    return db.update(COLLECTION, (a) => a.id === id, updates);
  },

  toPublic(account) {
    if (!account) return null;
    return { ...account };
  },
};

module.exports = AccountModel;
