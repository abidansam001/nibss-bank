'use strict';

const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const errorHandler = require('./middleware/error.middleware');
const { error: errRes } = require('./utils/response');

const app = express();

// ── Security headers ────────────────────────────────────────────────────────
app.use(helmet());

// ── Request logging ─────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// ── Body parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Global rate limiter ─────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests, please try again later' },
}));

// ── API version prefix ──────────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  return errRes(res, `Route ${req.method} ${req.path} not found`, 404);
});

// ── Global error handler ────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
