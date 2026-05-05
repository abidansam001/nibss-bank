'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('../utils/database');

const COLLECTION = 'customers';

const CustomerStatus = {
  PENDING: 'pending',           // registered but not verified
  VERIFIED: 'verified',         // BVN/NIN verified
  ONBOARDED: 'onboarded',       // account created
  SUSPENDED: 'suspended',
};

const CustomerModel = {
  StatusEnum: CustomerStatus,

  create(data) {
    const customer = {
      id: uuidv4(),
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase().trim(),
      phone: data.phone,
      dateOfBirth: data.dateOfBirth,
      address: data.address || null,
      passwordHash: data.passwordHash,
      status: CustomerStatus.PENDING,
      verificationType: null,    // 'bvn' | 'nin'
      verificationId: null,      // masked BVN/NIN reference
      nibssCustomerId: null,     // returned by NIBSS after verification
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return db.insert(COLLECTION, customer);
  },

  findById(id) {
    return db.findOne(COLLECTION, (c) => c.id === id);
  },

  findByEmail(email) {
    return db.findOne(COLLECTION, (c) => c.email === email.toLowerCase().trim());
  },

  update(id, updates) {
    return db.update(COLLECTION, (c) => c.id === id, updates);
  },

  /**
   * Return a safe public view of a customer (no password hash).
   */
  toPublic(customer) {
    if (!customer) return null;
    const { passwordHash, verificationId, ...safe } = customer;
    return safe;
  },
};

module.exports = CustomerModel;
