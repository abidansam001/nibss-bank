'use strict';

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data/db.json');
const DB_DIR = path.join(__dirname, '../../data');

/**
 * Simple file-based JSON database.
 * Collections: customers, accounts, transactions, onboarding_sessions
 */
class Database {
  constructor() {
    this._ensureDir();
    this._data = this._load();
  }

  _ensureDir() {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify({
        customers: [],
        accounts: [],
        transactions: [],
        onboarding_sessions: [],
      }, null, 2));
    }
  }

  _load() {
    try {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    } catch {
      return { customers: [], accounts: [], transactions: [], onboarding_sessions: [] };
    }
  }

  _save() {
    fs.writeFileSync(DB_PATH, JSON.stringify(this._data, null, 2));
  }

  // ── Generic helpers ──────────────────────────────────────────────────────────

  findOne(collection, predicate) {
    return this._data[collection].find(predicate) || null;
  }

  findMany(collection, predicate) {
    if (!predicate) return [...this._data[collection]];
    return this._data[collection].filter(predicate);
  }

  insert(collection, doc) {
    this._data[collection].push(doc);
    this._save();
    return doc;
  }

  update(collection, predicate, updates) {
    const idx = this._data[collection].findIndex(predicate);
    if (idx === -1) return null;
    this._data[collection][idx] = { ...this._data[collection][idx], ...updates, updatedAt: new Date().toISOString() };
    this._save();
    return this._data[collection][idx];
  }

  count(collection, predicate) {
    if (!predicate) return this._data[collection].length;
    return this._data[collection].filter(predicate).length;
  }
}

module.exports = new Database();
