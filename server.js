'use strict';

require('dotenv').config();
const app = require('./src/app');
const logger = require('./src/utils/logger');

const PORT = process.env.PORT || 3000;
const BANK_NAME = process.env.BANK_NAME || 'PhoenixTrust Bank';

const server = app.listen(PORT, () => {
  logger.info(`${BANK_NAME} Backend started`, {
    port: PORT,
    env: process.env.NODE_ENV || 'development',
    api: `http://localhost:${PORT}/api/v1`,
  });
  logger.info('Core banking endpoints ready', {
    health: `GET  /api/v1/health`,
    register: `POST /api/v1/auth/register`,
    login: `POST /api/v1/auth/login`,
    verifyBvn: `POST /api/v1/onboarding/verify-bvn`,
    verifyNin: `POST /api/v1/onboarding/verify-nin`,
    createAccount: `POST /api/v1/accounts`,
    balance: `GET  /api/v1/accounts/balance`,
    nameEnquiry: `GET  /api/v1/transfers/name-enquiry`,
    intraTransfer: `POST /api/v1/transfers/intra`,
    interTransfer: `POST /api/v1/transfers/inter`,
    txHistory: `GET  /api/v1/transactions`,
    txStatus: `GET  /api/v1/transfers/status/:reference`,
  });
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { message: err.message, stack: err.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason: String(reason) });
});
