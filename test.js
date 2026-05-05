'use strict';

const axios = require('axios');

const BASE = 'http://localhost:3000/api/v1';
const EMAIL = `adaeze.${Date.now()}@example.com`;
const PASSWORD = 'SecurePass123!';

let passed = 0;
let failed = 0;
let token = '';
let accountNumber = '';
let lastReference = '';

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label} ${detail}`);
    failed++;
  }
}

const api = axios.create({ baseURL: BASE, timeout: 120000 });

async function run() {
  console.log('\n══════════════════════════════════════════════════════');
  console.log('   WAKC Bank — Live Integration Test');
  console.log('══════════════════════════════════════════════════════\n');

  // ── 1. Health ────────────────────────────────────────────────────────────
  console.log('1. Health Check');
  const health = await api.get('/health');
  assert('Server is running', health.status === 200);
  assert('Bank name present', !!health.data.data.bank);
  console.log(`   Bank: ${health.data.data.bank}`);

  // ── 2. Register ──────────────────────────────────────────────────────────
  console.log('\n2. Register Customer');
  const reg = await api.post('/auth/register', {
    firstName: 'Adaeze',
    lastName: 'Okonkwo',
    email: EMAIL,
    phone: '08012345678',
    dateOfBirth: '1995-06-15',
    password: PASSWORD,
  }).catch(e => e.response);
  assert('Register returns 201', reg.status === 201);
  assert('Status is pending', reg.data.data?.customer?.status === 'pending');
  console.log(`   Email: ${EMAIL}`);

  // ── 3. Login ─────────────────────────────────────────────────────────────
  console.log('\n3. Login');
  const login = await api.post('/auth/login', { email: EMAIL, password: PASSWORD })
    .catch(e => e.response);
  assert('Login returns 200', login.status === 200);
  assert('Token received', !!login.data.data?.token);
  token = login.data.data?.token;

  // ── 4. Onboarding status ─────────────────────────────────────────────────
  console.log('\n4. Onboarding Status');
  const status = await api.get('/onboarding/status', {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);
  assert('Status endpoint works', status.status === 200);
  assert('Status is pending', status.data.data?.status === 'pending');

  // ── 5. Account blocked before verification ────────────────────────────────
  console.log('\n5. Account Creation Blocked (not yet verified)');
  const earlyAcc = await api.post('/accounts', { accountType: 'savings' }, {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);
  assert('Account creation blocked', earlyAcc.status === 403);

  // ── 6. BVN Verification (calls real NIBSS) ────────────────────────────────
  console.log('\n6. BVN Verification → NIBSS');
  console.log('   Calling POST /api/validateBvn on NibssByPhoenix...');
  const bvn = await api.post('/onboarding/verify-bvn', { bvn: '12345678901' }, {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);

  console.log(`   NIBSS response status: ${bvn.status}`);
  console.log(`   Message: ${bvn.data?.message}`);

  if (bvn.status === 200) {
    assert('BVN verified successfully', true);
    assert('Customer status updated', bvn.data.data?.customer?.status === 'verified');
  } else {
    console.log('   ⚠️  NIBSS BVN validation response:', JSON.stringify(bvn.data, null, 2));
    assert('BVN verification (check NIBSS response above)', false, '← inspect response');
  }

  // Re-login to get fresh token with updated status
  const login2 = await api.post('/auth/login', { email: EMAIL, password: PASSWORD })
    .catch(e => e.response);
  token = login2.data.data?.token;

  // ── 7. Create Account ────────────────────────────────────────────────────
  console.log('\n7. Create Bank Account');
  const createAcc = await api.post('/accounts', { accountType: 'savings' }, {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);

  console.log(`   Response status: ${createAcc.status}`);
  if (createAcc.status === 201) {
    assert('Account created', true);
    assert('Balance is ₦15,000', createAcc.data.data?.account?.balance === 15000);
    assert('Account number is 10 digits', createAcc.data.data?.account?.accountNumber?.length === 10);
    accountNumber = createAcc.data.data?.account?.accountNumber;
    console.log(`   Account Number: ${accountNumber}`);
    console.log(`   Balance: ₦${createAcc.data.data?.account?.balance?.toLocaleString()}`);
  } else {
    console.log('   Response:', JSON.stringify(createAcc.data, null, 2));
    assert('Account created', false, '← inspect response above');
  }

  // ── 8. Balance Check ─────────────────────────────────────────────────────
  console.log('\n8. Balance Check');
  const bal = await api.get('/accounts/balance', {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);
  assert('Balance check returns 200', bal.status === 200);
  assert('Balance is ₦15,000', bal.data.data?.balance === 15000);
  console.log(`   Balance: ₦${bal.data.data?.balance?.toLocaleString()}`);

  // ── 9. Name Enquiry ───────────────────────────────────────────────────────
  console.log('\n9. Name Enquiry (intra-bank)');
  if (accountNumber) {
    const enquiry = await api.get(`/transfers/name-enquiry?accountNumber=${accountNumber}&bankCode=490`, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(e => e.response);
    assert('Name enquiry returns 200', enquiry.status === 200);
    assert('Account name found', !!enquiry.data.data?.accountName);
    console.log(`   Account Name: ${enquiry.data.data?.accountName}`);
  } else {
    console.log('   ⚠️  Skipped — no account number available');
  }

  // ── 10. Transaction History ───────────────────────────────────────────────
  console.log('\n10. Transaction History');
  const history = await api.get('/transactions', {
    headers: { Authorization: `Bearer ${token}` }
  }).catch(e => e.response);
  assert('History returns 200', history.status === 200);
  assert('Has initial funding transaction', history.data.data?.transactions?.length > 0);
  console.log(`   Total transactions: ${history.data.data?.transactions?.length}`);

  if (history.data.data?.transactions?.length > 0) {
    lastReference = history.data.data.transactions[0].reference;
    console.log(`   Latest reference: ${lastReference}`);
  }

  // ── 11. Transaction Status ────────────────────────────────────────────────
  console.log('\n11. Transaction Status Check');
  if (lastReference) {
    const txStatus = await api.get(`/transfers/status/${lastReference}`, {
      headers: { Authorization: `Bearer ${token}` }
    }).catch(e => e.response);
    assert('Status check returns 200', txStatus.status === 200);
    assert('Reference matches', txStatus.data.data?.reference === lastReference);
    console.log(`   Status: ${txStatus.data.data?.status}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════════════════');
  console.log(`   Results: ${passed} passed, ${failed} failed`);
  if (accountNumber) {
    console.log(`\n   📋 Your account number: ${accountNumber}`);
    console.log('   Share this with colleagues for transfer testing.');
  }
  console.log('══════════════════════════════════════════════════════\n');
}

run().catch(err => {
  console.error('\n💥 Test crashed:', err.message);
  process.exit(1);
});