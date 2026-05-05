'use strict';

const CustomerModel = require('../models/customer.model');
const OnboardingSessionModel = require('../models/onboardingSession.model');
const nibssApi = require('./nibssApi.service');
const logger = require('../utils/logger');

// Mask ID number: show only last 4 digits
const maskId = (id) => `${'*'.repeat(id.length - 4)}${id.slice(-4)}`;

class OnboardingService {
  /**
   * Verify customer via BVN.
   * Calls NIBSS, updates customer status to 'verified' on success.
   */
  async verifyBvn(customerId, bvn) {
    const customer = CustomerModel.findById(customerId);
    if (!customer) throw this._notFound('Customer not found');
    if (customer.status === 'verified' || customer.status === 'onboarded') {
      throw this._conflict('Customer is already verified');
    }

    // Create session record
    const session = OnboardingSessionModel.create({
      customerId,
      type: 'bvn',
      idNumberMasked: maskId(bvn),
    });

    try {
      const nibssResponse = await nibssApi.verifyBvn(bvn);
      

      const verified = this._isNibssVerificationSuccessful(nibssResponse);
      if (!verified) {
        OnboardingSessionModel.update(session.id, {
          status: OnboardingSessionModel.StatusEnum.FAILED,
          nibssRawResponse: nibssResponse,
        });
        throw this._badRequest('BVN verification failed. Details do not match records');
      }

      // Mark session and customer as verified
      OnboardingSessionModel.update(session.id, {
        status: OnboardingSessionModel.StatusEnum.VERIFIED,
        nibssVerificationRef: nibssResponse.reference || nibssResponse.transactionRef,
        nibssRawResponse: nibssResponse,
      });

      const updatedCustomer = CustomerModel.update(customerId, {
        status: CustomerModel.StatusEnum.VERIFIED,
        verificationType: 'bvn',
        verificationId: maskId(bvn),
        nibssCustomerId: nibssResponse.customerId || nibssResponse.id || null,
      });

      logger.info('Customer BVN verified', { customerId, sessionId: session.id });
      return {
        verified: true,
        message: 'BVN verified successfully. You can now create your bank account',
        customer: CustomerModel.toPublic(updatedCustomer),
      };
    } catch (err) {
      if (!err.statusCode) {
        // NIBSS API call failed
        OnboardingSessionModel.update(session.id, {
          status: OnboardingSessionModel.StatusEnum.FAILED,
        });
      }
      throw err;
    }
  }

  /**
   * Verify customer via NIN.
   */
  async verifyNin(customerId, nin) {
    const customer = CustomerModel.findById(customerId);
    if (!customer) throw this._notFound('Customer not found');
    if (customer.status === 'verified' || customer.status === 'onboarded') {
      throw this._conflict('Customer is already verified');
    }

    const session = OnboardingSessionModel.create({
      customerId,
      type: 'nin',
      idNumberMasked: maskId(nin),
    });

    try {
     const nibssResponse = await nibssApi.verifyNin(nin);
      

      const verified = this._isNibssVerificationSuccessful(nibssResponse);
      if (!verified) {
        OnboardingSessionModel.update(session.id, {
          status: OnboardingSessionModel.StatusEnum.FAILED,
          nibssRawResponse: nibssResponse,
        });
        throw this._badRequest('NIN verification failed. Details do not match records');
      }

      OnboardingSessionModel.update(session.id, {
        status: OnboardingSessionModel.StatusEnum.VERIFIED,
        nibssVerificationRef: nibssResponse.reference || nibssResponse.transactionRef,
        nibssRawResponse: nibssResponse,
      });

      const updatedCustomer = CustomerModel.update(customerId, {
        status: CustomerModel.StatusEnum.VERIFIED,
        verificationType: 'nin',
        verificationId: maskId(nin),
        nibssCustomerId: nibssResponse.customerId || nibssResponse.id || null,
      });

      logger.info('Customer NIN verified', { customerId, sessionId: session.id });
      return {
        verified: true,
        message: 'NIN verified successfully. You can now create your bank account',
        customer: CustomerModel.toPublic(updatedCustomer),
      };
    } catch (err) {
      if (!err.statusCode) {
        OnboardingSessionModel.update(session.id, { status: 'failed' });
      }
      throw err;
    }
  }

  /**
   * Get onboarding status for a customer.
   */
  getStatus(customerId) {
    const customer = CustomerModel.findById(customerId);
    if (!customer) throw this._notFound('Customer not found');

    const sessions = OnboardingSessionModel.findByCustomerId(customerId);
    const AccountModel = require('../models/account.model');
    const account = AccountModel.findByCustomerId(customerId);

    return {
      customerId,
      status: customer.status,
      verificationType: customer.verificationType,
      hasAccount: !!account,
      sessions: sessions.map((s) => ({
        id: s.id,
        type: s.type,
        status: s.status,
        idMasked: s.idNumberMasked,
        createdAt: s.createdAt,
      })),
    };
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  _isNibssVerificationSuccessful(response) {
    // Adapt based on actual NIBSS response shape.
    // Common patterns: { verified: true }, { status: 'success' }, { data: { verified: true } }
    if (!response) return false;
    const data = response.data || response;
    return (
      data.verified === true ||
      data.status === 'success' ||
      data.status === 'verified' ||
      data.responseCode === '00' ||
      data.statusCode === '00'
    );
  }

  _notFound(msg) { const e = new Error(msg); e.statusCode = 404; return e; }
  _conflict(msg) { const e = new Error(msg); e.statusCode = 409; return e; }
  _badRequest(msg) { const e = new Error(msg); e.statusCode = 400; return e; }
}

module.exports = new OnboardingService();
