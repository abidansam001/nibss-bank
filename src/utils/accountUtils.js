'use strict';

const db = require('./database');

/**
 * Generate a unique 10-digit NUBAN-style account number.
 * Format: BBBBSSSSCC  (Bank 4 + Serial 4 + Check 2)
 */
function generateAccountNumber() {
  const bankPrefix = process.env.BANK_CODE ? process.env.BANK_CODE.slice(0, 4) : '9991';
  let accountNumber;
  let attempts = 0;

  do {
    const serial = String(Math.floor(Math.random() * 9000) + 1000);
    const check = String(Math.floor(Math.random() * 90) + 10);
    accountNumber = `${bankPrefix}${serial}${check}`;
    attempts++;
    if (attempts > 100) throw new Error('Could not generate unique account number');
  } while (db.findOne('accounts', (a) => a.accountNumber === accountNumber));

  return accountNumber;
}

module.exports = { generateAccountNumber };
