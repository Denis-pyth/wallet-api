# Wallet API

A production-grade digital wallet REST API built with NestJS, TypeORM, PostgreSQL, and Redis.

## Features

- JWT Authentication (Register, Login, Logout with token blacklisting)
- Wallet Management (Fund, Balance, Transaction History)
- Peer-to-Peer Transfers with double-entry bookkeeping
- Atomic database transactions to prevent money duplication
- Pessimistic locking to prevent race conditions
- Idempotency keys to prevent duplicate transfers
- Redis caching for wallet balance
- Cursor-based pagination for transaction history
- Request validation with DTOs

## Tech Stack

- **Framework:** NestJS
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** TypeORM
- **Cache/Session Store:** Redis (ioredis)
- **Auth:** JWT + Passport
- **Validation:** class-validator

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login | No |
| POST | `/api/auth/logout` | Logout (blacklists token) | Yes |

### Wallet
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/wallet/balance` | Get wallet balance | Yes |
| POST | `/api/wallet/fund` | Fund wallet | Yes |
| GET | `/api/wallet/transactions` | Get transaction history | Yes |

### Transfers
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/transfers` | Transfer funds to another user | Yes |

## Getting Started

### Prerequisites
- Node.js v18+
- PostgreSQL
- Redis

### Installation

```bash
git clone https://github.com/Denis-pyth/wallet-api
cd wallet-api
npm install
```

### Environment Variables

Create a `.env` file in the root:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=yourpassword
DB_NAME=wallet_db

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d

REDIS_HOST=localhost
REDIS_PORT=6379
```

### Run

```bash
# development
npm run start:dev

# production
npm run build
npm run start:prod
```

## Key Concepts Implemented

### Double-Entry Bookkeeping
Every transfer writes two ledger entries — a debit on the sender's side and a credit on the receiver's side. Money never appears or disappears, it only moves.

### Atomic Transactions
All balance updates and ledger writes happen inside a single database transaction. If anything fails, everything rolls back automatically.

### Pessimistic Locking
Wallet rows are locked during transfers to prevent race conditions when concurrent requests hit the same wallet.

### Idempotency
Every transfer requires a client-generated idempotency key. Duplicate requests return the original result without reprocessing.