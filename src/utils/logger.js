'use strict';

const log = (level, msg, meta = {}) => {
  const entry = { timestamp: new Date().toISOString(), level, msg, ...meta };
  console.log(JSON.stringify(entry));
};

module.exports = {
  info: (msg, meta) => log('INFO', msg, meta),
  warn: (msg, meta) => log('WARN', msg, meta),
  error: (msg, meta) => log('ERROR', msg, meta),
  debug: (msg, meta) => log('DEBUG', msg, meta),
};
