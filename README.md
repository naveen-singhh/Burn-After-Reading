# 🔥 Burn-After-Reading Secret Sharing Backend Service

A production-ready, highly secure Node.js and Express backend service for sharing self-destructing secrets. When a secret is fetched by its unique retrieval token, it is **permanently and atomically deleted** from database/memory storage at the exact millisecond of read, ensuring it can never be read a second time.

---

## 💡 What We Did & Why (Architecture Explanation)

To build a production-grade secret sharing service, every architectural decision was made with security, performance, and clean code principles in mind:

### 1. Cryptographic Token Generation (`src/utils/crypto.js`)
* **What**: We generate tokens using `crypto.randomBytes(32).toString('hex')` producing a 64-character token with 256 bits of cryptographic entropy.
* **Why**: Standard auto-increment IDs or predictable UUIDs can be guessed or brute-forced by an attacker. Cryptographically secure random bytes guarantee non-deterministic, unguessable tokens.

### 2. Atomic Burn-After-Reading Storage Layer (`src/services/`)
* **What**: We implemented a pluggable storage architecture supporting both **In-Memory Map** (`memoryStore.js`) and **MongoDB** (`mongoStore.js`).
* **Why**:
  * **In-Memory Store**: Out-of-the-box zero setup. In the `getAndBurnSecret` method, fetching the record and calling `map.delete(token)` happens synchronously in the single-threaded Node.js event loop tick, guaranteeing zero window for race conditions.
  * **MongoDB Store**: Uses Mongoose `SecretModel.findOneAndDelete({ token, expiresAt: { $gt: new Date() } })`. `findOneAndDelete` is an atomic MongoDB engine operation. MongoDB finds and removes the document in a single step, preventing concurrent requests from reading it twice.

### 3. Automatic Expiration (TTL Garbage Collection)
* **What**: Secrets support a Time-To-Live (TTL). Unread secrets automatically self-destruct after expiration (default 24 hours).
* **Why**: If a secret link is created but the recipient never opens it, keeping it indefinitely poses a security risk. In-Memory store uses a background GC timer; MongoDB uses native TTL indexes (`expireAfterSeconds: 0`).

### 4. Input Validation & Defense-in-Depth (`src/middleware/`)
* **What**: Request body and param validation (`validateCreateSecret`, `validateGetSecret`), rate limiting (`createSecretLimiter`), and security headers (`helmet`, `cors`).
* **Why**: Prevents empty payload submissions, oversized payload denial of service attacks (max 50,000 chars), brute force token probing, and malicious origin requests.

### 5. Modular Controller-Service-Route Architecture
* **What**: Clean separation between Routes (`secret.routes.js`), Controllers (`secret.controller.js`), Services (`secret.service.js`), and Storage Adapters (`memoryStore.js`/`mongoStore.js`).
* **Why**: Adheres to Single Responsibility Principle (SRP) making code easy to maintain, test, extend, and switch storage adapters without changing HTTP handling logic.

---

## 📁 Project Directory Structure

```
Burn After Reading/
├── src/
│   ├── config/
│   │   └── config.js            # Configuration & environment variable loader
│   ├── controllers/
│   │   └── secret.controller.js  # HTTP Request handlers (POST / GET)
│   ├── middleware/
│   │   ├── error.middleware.js   # Centralized error handler & 404 handler
│   │   ├── rateLimiter.js        # Express rate-limiter protection
│   │   └── validate.middleware.js# Input validation middleware
│   ├── models/
│   │   └── Secret.js            # MongoDB Mongoose Schema with TTL index
│   ├── routes/
│   │   └── secret.routes.js     # API Route definitions (/api/secrets)
│   ├── services/
│   │   ├── memoryStore.js       # In-Memory atomic store with GC
│   │   ├── mongoStore.js        # MongoDB atomic store (findOneAndDelete)
│   │   └── secret.service.js    # Core secret service coordinator
│   ├── utils/
│   │   ├── appError.js          # Custom operational error class
│   │   └── crypto.js            # High-entropy token generator
│   ├── app.js                   # Express app setup & middleware pipeline
│   └── server.js                # Server entry point & graceful shutdown
├── public/                      # Interactive Web UI client
│   ├── index.html
│   ├── style.css
│   └── app.js
├── tests/
│   └── secret.test.js           # Automated integration test suite
├── .env                         # Environment variable configuration
├── .env.example                 # Example configuration template
├── package.json                 # Project dependencies & npm scripts
└── README.md                    # Project documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
* **Node.js**: v18.0.0 or higher

### 1. Installation
Clone or navigate to the workspace directory and install dependencies:
```bash
npm install
```

### 2. Configuration (`.env`)
By default, the app runs in **In-Memory** mode with zero database setup required:
```env
PORT=3000
NODE_ENV=development
STORAGE_TYPE=memory
DEFAULT_TTL_SECONDS=86400
BASE_URL=http://localhost:3000
```
*(To use MongoDB, change `STORAGE_TYPE=mongodb` and set `MONGODB_URI=mongodb://localhost:27017/burn_after_reading`)*

### 3. Start the Server
* **Development Mode** (with auto-reload):
  ```bash
  npm run dev
  ```
* **Production Mode**:
  ```bash
  npm start
  ```

---

## 📡 API Reference

### 1. Create a Secret
Generates a unique self-destructing secret link.

* **Endpoint**: `POST /api/secrets`
* **Content-Type**: `application/json`
* **Request Body**:
  ```json
  {
    "secret": "My confidential database password is: super-secret-pass-99!",
    "ttl": 86400
  }
  ```
  *(Note: `ttl` is optional, in seconds. Default is 86400 = 24h, max is 7 days)*

* **Response (201 Created)**:
  ```json
  {
    "status": "success",
    "message": "Secret created successfully. It will self-destruct upon first reading.",
    "data": {
      "token": "4f8a91b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0",
      "retrievalUrl": "http://localhost:3000/api/secrets/4f8a91b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0",
      "expiresAt": "2026-07-31T00:50:00.000Z"
    }
  }
  ```

---

### 2. Retrieve & Burn Secret
Fetches the secret and **immediately deletes it** from backend storage.

* **Endpoint**: `GET /api/secrets/:token`
* **Response - First Read (200 OK)**:
  ```json
  {
    "status": "success",
    "message": "Secret retrieved and permanently deleted from storage.",
    "data": {
      "secret": "My confidential database password is: super-secret-pass-99!",
      "createdAt": "2026-07-30T00:50:00.000Z",
      "burnedAt": "2026-07-30T00:51:00.000Z"
    }
  }
  ```

* **Response - Second Read / Burned / Non-existent (404 Not Found)**:
  ```json
  {
    "status": "fail",
    "message": "Secret not found or has already been burned"
  }
  ```

---

## 🧪 How to Test

### Method A: Running Automated Integration Tests
Run the automated test suite using Node's built-in test runner:
```bash
npm test
```
Tests automatically verify:
1. Successful secret creation (`POST /api/secrets`).
2. First read returns `200 OK` with secret payload.
3. Second read with same token returns `404 Not Found` (verifying burn guarantee).
4. Validation errors for empty body or invalid token format.

---

### Method B: Testing via cURL (Command Line)

1. **Create a secret**:
   ```bash
   curl -X POST http://localhost:3000/api/secrets \
     -H "Content-Type: application/json" \
     -d '{"secret": "Super confidential message for John Doe", "ttl": 3600}'
   ```
   *Copy the `token` from the JSON response.*

2. **Retrieve secret (First Read - Succeeds)**:
   ```bash
   curl http://localhost:3000/api/secrets/<PASTE_TOKEN_HERE>
   ```
   *Output: Returns the secret payload.*

3. **Retrieve secret again (Second Read - Fails with 404)**:
   ```bash
   curl http://localhost:3000/api/secrets/<PASTE_TOKEN_HERE>
   ```
   *Output:*
   ```json
   {"status":"fail","message":"Secret not found or has already been burned"}
   ```

---

### Method C: Testing via Interactive Web Interface
1. Start the server with `npm start`.
2. Open your web browser at `http://localhost:3000`.
3. Type a secret message and click **Generate Secret Link**.
4. Click **Open & Read Secret Now (Burns It!)** to view and burn the secret.
5. Click **Try Refreshing / Fetching Token Again** to witness the 404 Burn Guarantee in real time!
