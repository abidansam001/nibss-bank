'use strict';

const { v4: uuidv4 } = require('uuid');
const db = require('../utils/database');

const COLLECTION = 'onboarding_sessions';

const SessionStatus = {
  INITIATED: 'initiated',
  VERIFIED: 'verified',
  FAILED: 'failed',
  EXPIRED: 'expired',
};

const OnboardingSessionModel = {
  StatusEnum: SessionStatus,

  create(data) {
    const session = {
      id: uuidv4(),
      customerId: data.customerId,
      type: data.type,                   // 'bvn' | 'nin'
      idNumberMasked: data.idNumberMasked, // e.g. "****1234"
      nibssVerificationRef: null,
      status: SessionStatus.INITIATED,
      attempts: 0,
      nibssRawResponse: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return db.insert(COLLECTION, session);
  },

  findByCustomerId(customerId) {
    return db.findMany(COLLECTION, (s) => s.customerId === customerId);
  },

  findLatestByCustomerId(customerId) {
    const sessions = db.findMany(COLLECTION, (s) => s.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return sessions[0] || null;
  },

  update(id, updates) {
    return db.update(COLLECTION, (s) => s.id === id, updates);
  },
};

module.exports = OnboardingSessionModel;
