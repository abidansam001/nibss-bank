# PhoenixTrust Bank — Core Banking Backend

A production-grade Node.js/Express backend integrated with **NibssByPhoenix** APIs, implementing customer onboarding, account management, and core banking operations.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Register your bank with NibssByPhoenix
```bash
curl -X POST http://localhost:3000/api/v1/admin/register-bank \
  -H "Content-Type: application/json" \
  -H "x-admin-secret: admin_super_secret_change_me" \
  -d '{"email": "your@email.com", "bankName": "PhoenixTrust Bank"}'
```
You'll receive API credentials via email. Add them to `.env`.

### 3. Configure `.env`
```env
NIBSS_API_KEY=your_api_key_from_email
NIBSS_SECRET_KEY=your_secret_key_from_email
JWT_SECRET=your_strong_random_secret
ADMIN_SECRET=your_admin_secret
```

### 4. Start the server
```bash
npm start
# → http://localhost:3000/api/v1
```

### 5. Run tests
```bash
npm test
# → 51/51 tests pass (all business rules validated)
```

---

## 🏦 Architecture

```
PhoenixTrust Bank Backend
├── src/
│   ├── controllers/      # HTTP request handlers
│   ├── services/         # Business logic
│   │   ├── auth.service.js          # Registration, login, JWT
│   │   ├── onboarding.service.js    # BVN/NIN verification via NIBSS
│   │   ├── account.service.js       # Account creation & balance
│   │   ├── transfer.service.js      # Intra/inter-bank transfers
│   │   ├── transaction.service.js   # History & data isolation
│   │   └── nibssApi.service.js      # NibssByPhoenix API wrapper
│   ├── models/           # Data access layer
│   ├── middleware/        # Auth, validation, error handling
│   ├── routes/           # API route definitions
│   └── utils/            # DB, logger, response helpers
├── data/db.json          # Persistent JSON store (auto-created)
├── server.js             # Entry point
└── test.js               # Integration test suite
```

---

## 📋 API Reference

**Base URL:** `http://localhost:3000/api/v1`

**Authentication:** `Authorization: Bearer <jwt_token>`

### System
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | None | System health check |
| POST | `/admin/register-bank` | Admin secret | Register bank with NibssByPhoenix |

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | None | Register a new customer |
| POST | `/auth/login` | None | Login and get JWT token |
| GET | `/auth/me` | JWT | Get current customer profile |

### Onboarding / KYC
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/onboarding/status` | JWT | Get onboarding status |
| POST | `/onboarding/verify-bvn` | JWT | Verify BVN (must do before account creation) |
| POST | `/onboarding/verify-nin` | JWT | Verify NIN (alternative to BVN) |

### Account Management
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/accounts` | JWT + Verified | Create bank account (max 1 per customer) |
| GET | `/accounts/me` | JWT + Account | Get account details |
| GET | `/accounts/balance` | JWT + Account | Check account balance |

### Transfers
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/transfers/name-enquiry?accountNumber=&bankCode=` | JWT + Account | Verify recipient details |
| POST | `/transfers/intra` | JWT + Account | Intra-bank transfer |
| POST | `/transfers/inter` | JWT + Account | Inter-bank transfer |
| GET | `/transfers/status/:reference` | JWT + Account | Check transaction status |

### Transaction History
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/transactions?page=1&limit=20` | JWT + Account | Paginated transaction history |
| GET | `/transactions/:reference` | JWT + Account | Single transaction detail |

---

## 📝 Request/Response Examples

### Register Customer
```bash
POST /api/v1/auth/register
{
  "firstName": "Adaeze",
  "lastName": "Okonkwo",
  "email": "adaeze@example.com",
  "phone": "08012345678",
  "dateOfBirth": "1995-06-15",
  "password": "SecurePass123!"
}
```

### Verify BVN
```bash
POST /api/v1/onboarding/verify-bvn
Authorization: Bearer <token>
{
  "bvn": "12345678901"   # 11 digits, no real BVN
}
```

### Create Account
```bash
POST /api/v1/accounts
Authorization: Bearer <token>
{
  "accountType": "savings"   # or "current"
}
# Response includes account pre-funded with ₦15,000
```

### Intra-bank Transfer
```bash
POST /api/v1/transfers/intra
Authorization: Bearer <token>
{
  "toAccountNumber": "9991234567",
  "amount": 5000,
  "narration": "Rent payment"
}
```

### Inter-bank Transfer
```bash
POST /api/v1/transfers/inter
Authorization: Bearer <token>
{
  "toAccountNumber": "0123456789",
  "toBankCode": "058",
  "amount": 10000,
  "narration": "Business payment"
}
```

### Name Enquiry
```bash
GET /api/v1/transfers/name-enquiry?accountNumber=9991234567&bankCode=999123
Authorization: Bearer <token>
```

---

## 🔒 Security Features

- **JWT authentication** (24h expiry, RS256-compatible)
- **bcrypt password hashing** (12 salt rounds)
- **Helmet.js** security headers
- **Rate limiting**: global (300/15min), login (10/15min), transfers (20/min)
- **Data isolation**: customers can ONLY access their own transactions
- **Input validation**: Joi schema validation on all endpoints
- **No real BVN/NIN**: system enforces fake ID numbers in sandbox mode

## 💼 Business Rules Enforced

| Rule | Implementation |
|------|----------------|
| BVN/NIN required before account | `requireVerified` middleware |
| 1 account per customer | `AccountModel.hasAccount()` check |
| ₦15,000 initial funding | Auto-credited on account creation |
| No overdrafts | Balance check before every transfer |
| No self-transfers | Account number equality check |
| Transaction history isolation | `customerId` filter on all queries |
| Cross-customer data access blocked | `403 Forbidden` on ownership mismatch |

---

## 🏗️ NibssByPhoenix Integration

All NIBSS calls use graceful fallback — if NIBSS is unreachable (sandbox/dev), operations continue locally. In production, real NIBSS responses are required.

**Endpoints used:**
- `POST /onboarding` — Bank registration
- `POST /verification/bvn` — BVN verification
- `POST /verification/nin` — NIN verification  
- `GET /accounts/name-enquiry` — Name enquiry
- `POST /transfers/intra` — Intra-bank transfer
- `POST /transfers/inter` — Inter-bank transfer
- `GET /accounts/:accountNumber/balance` — Balance sync
- `GET /transactions/:reference/status` — Transaction status

**Credentials:** Passed via `x-api-key` and `x-secret-key` headers on every request.
