# Mock AA Server - API Reference

Complete API documentation for the Mock Account Aggregator server.

**Base URL**: `http://localhost:3001`

---

## Endpoints Overview

### Account Discovery & Linking
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/Accounts/discover` | Find accounts by mobile number |
| POST | `/Accounts/link` | Initiate account linking (sends OTP) |
| POST | `/Accounts/link/verify` | Verify OTP and complete linking |
| GET | `/Accounts/linked/:mobile` | Get linked accounts |

### Consent & Data Flow
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/Consent` | Create consent request |
| GET | `/Consent/handle/:consentHandle` | Check consent status |
| POST | `/FI/request` | Request financial data |
| GET | `/FI/fetch/:sessionId` | Fetch financial data |
| GET | `/Heartbeat` | Health check |

---

## Complete Flow

```
1. Discover Accounts  →  Find user's accounts by mobile
2. Link Account       →  Send OTP to verify ownership
3. Verify OTP         →  Complete account linking
4. Create Consent     →  Request permission to access data
5. Check Status       →  Verify consent is approved
6. Request FI         →  Initiate data fetch
7. Fetch FI           →  Get actual financial data
```

---

## Account Discovery & Linking APIs

### 1. Discover Accounts

Find accounts associated with a mobile number.

**Endpoint**: `POST /Accounts/discover`

**Request**:
```json
{
  "mobile": "9876543210"
}
```

**Response**:
```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "txnid": "abc-123",
  "DiscoveredAccounts": [
    {
      "fiType": "DEPOSIT",
      "fipId": "HDFC-FIP",
      "maskedAccNumber": "XXXX1234",
      "accType": "SAVINGS",
      "linkRefNumber": "HDFC-SAV-001",
      "status": "DISCOVERED"
    },
    {
      "fiType": "MUTUAL_FUNDS",
      "fipId": "CAMS-FIP",
      "maskedAccNumber": "XXXX5678",
      "accType": "MUTUAL_FUNDS",
      "linkRefNumber": "MF-PRIYA-001",
      "status": "DISCOVERED"
    }
  ]
}
```

**Test Mobile Numbers**:
| Mobile | User |
|--------|------|
| `9876543210` | priya@aa |
| `9123456780` | ramesh@aa |
| `9445678901` | suresh@aa |

---

### 2. Initiate Account Linking

Start the linking process. Sends OTP to user's mobile.

**Endpoint**: `POST /Accounts/link`

**Request**:
```json
{
  "linkRefNumber": "HDFC-SAV-001",
  "mobile": "9876543210"
}
```

**Response**:
```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:31:00.000Z",
  "txnid": "def-456",
  "RefNumber": "ref-xyz-789",
  "message": "OTP sent to registered mobile number",
  "hint": "Mock OTP is: 123456"
}
```

> **Note**: Mock OTP is always `123456`

---

### 3. Verify OTP & Complete Linking

Verify OTP to complete account linking.

**Endpoint**: `POST /Accounts/link/verify`

**Request**:
```json
{
  "refNumber": "ref-xyz-789",
  "otp": "123456"
}
```

**Response**:
```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:32:00.000Z",
  "txnid": "ghi-012",
  "linkRefNumber": "HDFC-SAV-001",
  "status": "LINKED",
  "message": "Account linked successfully"
}
```

**Error (Invalid OTP)**:
```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:32:00.000Z",
  "errorCode": "InvalidOTP",
  "errorMsg": "Invalid OTP. Hint: Use 123456"
}
```

---

### 4. Get Linked Accounts

Get all linked accounts for a mobile number.

**Endpoint**: `GET /Accounts/linked/:mobile`

**Response**:
```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:33:00.000Z",
  "LinkedAccounts": [
    {
      "fiType": "DEPOSIT",
      "fipId": "HDFC-FIP",
      "maskedAccNumber": "XXXX1234",
      "linkRefNumber": "HDFC-SAV-001",
      "linkedAt": "2025-01-15T10:32:00.000Z"
    }
  ]
}
```

---

## Consent & Data Flow APIs

### 5. Create Consent

Create a consent request to access user's financial data.

**Endpoint**: `POST /Consent`

### Request

```json
{
  "ver": "1.0",
  "txnid": "unique-transaction-id",
  "ConsentDetail": {
    "Customer": {
      "id": "priya@aa"
    },
    "fiTypes": ["DEPOSIT", "MUTUAL_FUNDS", "INSURANCE_POLICIES"],
    "FIDataRange": {
      "from": "2024-07-01T00:00:00Z",
      "to": "2025-01-15T00:00:00Z"
    }
  }
}
```

### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `ver` | string | Yes | API version ("1.0") |
| `txnid` | string | No | Transaction ID for tracking |
| `ConsentDetail.Customer.id` | string | Yes | User ID (priya@aa, ramesh@aa, suresh@aa) |
| `ConsentDetail.fiTypes` | array | No | FI types to request (defaults to all) |
| `ConsentDetail.FIDataRange.from` | string | No | Data start date (ISO 8601) |
| `ConsentDetail.FIDataRange.to` | string | No | Data end date (ISO 8601) |

### Response

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "txnid": "unique-transaction-id",
  "Customer": {
    "id": "priya@aa"
  },
  "ConsentHandle": "abc123-def456-ghi789"
}
```

### Example

```bash
curl -X POST http://localhost:3001/Consent \
  -H "Content-Type: application/json" \
  -d '{
    "ver": "1.0",
    "txnid": "txn-001",
    "ConsentDetail": {
      "Customer": {"id": "priya@aa"},
      "fiTypes": ["DEPOSIT", "MUTUAL_FUNDS"]
    }
  }'
```

---

## 2. Check Consent Status

Check if consent has been approved.

**Endpoint**: `GET /Consent/handle/:consentHandle`

### Response

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:31:00.000Z",
  "txnid": "xyz-123",
  "ConsentHandle": "abc123-def456-ghi789",
  "ConsentStatus": {
    "id": "consent-id-12345",
    "status": "READY"
  }
}
```

### Status Values

| Status | Description |
|--------|-------------|
| `READY` | Consent approved, can fetch data |
| `PENDING` | Waiting for user approval |
| `FAILED` | Consent rejected or expired |

### Example

```bash
curl http://localhost:3001/Consent/handle/abc123-def456-ghi789
```

---

## 3. Request Financial Information

Request to fetch financial data using approved consent.

**Endpoint**: `POST /FI/request`

### Request

```json
{
  "ver": "1.0",
  "txnid": "txn-002",
  "Consent": {
    "id": "consent-id-12345"
  },
  "FIDataRange": {
    "from": "2024-07-01T00:00:00Z",
    "to": "2025-01-15T00:00:00Z"
  }
}
```

### Request Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `Consent.id` | string | Yes | Consent ID from step 2 |
| `FIDataRange` | object | No | Override date range |

### Response

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:32:00.000Z",
  "txnid": "txn-002",
  "consentId": "consent-id-12345",
  "sessionId": "session-xyz-789"
}
```

### Example

```bash
curl -X POST http://localhost:3001/FI/request \
  -H "Content-Type: application/json" \
  -d '{
    "ver": "1.0",
    "txnid": "txn-002",
    "Consent": {"id": "consent-id-12345"}
  }'
```

---

## 4. Fetch Financial Information

Fetch the actual financial data.

**Endpoint**: `GET /FI/fetch/:sessionId`

### Response

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:33:00.000Z",
  "txnid": "xyz-456",
  "FI": [
    {
      "fipId": "HDFC-FIP",
      "fiType": "DEPOSIT",
      "data": {
        "linkRefNumber": "HDFC-SAV-001",
        "maskedAccNumber": "XXXX1234",
        "profile": {
          "holders": [{
            "name": "Priya Sharma",
            "pan": "ABCPS1234K"
          }]
        },
        "summary": {
          "currentBalance": 125000,
          "currency": "INR",
          "type": "SAVINGS"
        },
        "transactions": [
          {
            "txnId": "TXN001",
            "type": "CREDIT",
            "amount": 100000,
            "narration": "SALARY JAN 2025",
            "category": "SALARY"
          }
        ]
      }
    },
    {
      "fipId": "CAMS-FIP",
      "fiType": "MUTUAL_FUNDS",
      "data": {
        "summary": {
          "investmentValue": 150000,
          "currentValue": 172500
        },
        "holdings": [...]
      }
    }
  ]
}
```

### Example

```bash
curl http://localhost:3001/FI/fetch/session-xyz-789
```

---

## 5. Heartbeat

Check if server is running.

**Endpoint**: `GET /Heartbeat`

### Response

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:34:00.000Z",
  "Status": "UP"
}
```

### Example

```bash
curl http://localhost:3001/Heartbeat
```

---

## Complete Flow Example

```bash
# Step 1: Create consent
CONSENT_RESPONSE=$(curl -s -X POST http://localhost:3001/Consent \
  -H "Content-Type: application/json" \
  -d '{"ver":"1.0","ConsentDetail":{"Customer":{"id":"priya@aa"},"fiTypes":["DEPOSIT","MUTUAL_FUNDS","INSURANCE_POLICIES"]}}')

CONSENT_HANDLE=$(echo $CONSENT_RESPONSE | jq -r '.ConsentHandle')
echo "Consent Handle: $CONSENT_HANDLE"

# Step 2: Check consent status
STATUS_RESPONSE=$(curl -s http://localhost:3001/Consent/handle/$CONSENT_HANDLE)
CONSENT_ID=$(echo $STATUS_RESPONSE | jq -r '.ConsentStatus.id')
echo "Consent ID: $CONSENT_ID"

# Step 3: Request FI data
FI_REQUEST=$(curl -s -X POST http://localhost:3001/FI/request \
  -H "Content-Type: application/json" \
  -d "{\"ver\":\"1.0\",\"Consent\":{\"id\":\"$CONSENT_ID\"}}")

SESSION_ID=$(echo $FI_REQUEST | jq -r '.sessionId')
echo "Session ID: $SESSION_ID"

# Step 4: Fetch FI data
curl -s http://localhost:3001/FI/fetch/$SESSION_ID | jq
```

---

## Data Structures

### Deposit Account

```json
{
  "fiType": "DEPOSIT",
  "data": {
    "profile": {
      "holders": [{ "name": "", "pan": "", "mobile": "" }]
    },
    "summary": {
      "currentBalance": 125000,
      "currency": "INR",
      "type": "SAVINGS",
      "branch": "Mumbai",
      "ifscCode": "HDFC0001234",
      "status": "ACTIVE"
    },
    "transactions": [
      {
        "txnId": "TXN001",
        "type": "CREDIT|DEBIT",
        "mode": "UPI|NEFT|CARD|CASH",
        "amount": 10000,
        "currentBalance": 125000,
        "transactionTimestamp": "2025-01-01T10:30:00+05:30",
        "narration": "Description",
        "category": "SALARY|FOOD_DELIVERY|RENT|..."
      }
    ]
  }
}
```

### Mutual Funds

```json
{
  "fiType": "MUTUAL_FUNDS",
  "data": {
    "summary": {
      "investmentValue": 150000,
      "currentValue": 172500,
      "totalGain": 22500,
      "totalGainPercent": 15.0
    },
    "holdings": [
      {
        "schemeName": "Axis Bluechip Fund",
        "amc": "Axis Mutual Fund",
        "folioNo": "1234567890",
        "units": 150.25,
        "nav": 52.50,
        "currentValue": 78881.25,
        "investedValue": 70000,
        "gain": 8881.25,
        "schemeType": "EQUITY",
        "schemeCategory": "LARGE_CAP"
      }
    ]
  }
}
```

### Insurance Policies

```json
{
  "fiType": "INSURANCE_POLICIES",
  "data": {
    "policies": [
      {
        "policyName": "ICICI Pru iProtect Smart",
        "policyNumber": "POL123456789",
        "policyType": "TERM_LIFE|HEALTH|ENDOWMENT",
        "sumAssured": 5000000,
        "premiumAmount": 8500,
        "premiumFrequency": "YEARLY|MONTHLY",
        "policyStartDate": "2023-06-15",
        "policyEndDate": "2058-06-15",
        "status": "ACTIVE"
      }
    ]
  }
}
```

---

## Transaction Categories

| Category | Description |
|----------|-------------|
| `SALARY` | Salary credits |
| `FOOD_DELIVERY` | Swiggy, Zomato, etc. |
| `RENT` | Rent payments |
| `INVESTMENT` | SIP, lumpsum |
| `SHOPPING` | Amazon, Flipkart |
| `TRANSPORT` | Uber, Ola, fuel |
| `UTILITIES` | Electricity, water |
| `SUBSCRIPTION` | Netflix, Spotify |
| `MEDICAL` | Hospital, pharmacy |
| `EDUCATION` | School fees |
| `BUSINESS_INCOME` | Business revenue |
| `BUSINESS_EXPENSE` | Supplier payments |
| `SELF_TRANSFER` | Between own accounts |
| `INSURANCE` | Premium payments |
| `GROCERIES` | Grocery shopping |

---

## Error Responses

```json
{
  "ver": "1.0",
  "timestamp": "2025-01-15T10:35:00.000Z",
  "errorCode": "NotFound",
  "errorMsg": "Consent handle not found"
}
```

| Error Code | HTTP Status | Description |
|------------|-------------|-------------|
| `NotFound` | 404 | Resource not found |
| `InvalidConsent` | 404 | Consent not found or expired |
| `InvalidSession` | 404 | Session not found |
| `UserNotFound` | 404 | User data not found |

---

## Available Test Users

| User ID | Profile |
|---------|---------|
| `priya@aa` | 27, Software Engineer, ₹12 LPA |
| `ramesh@aa` | 42, Kirana Store Owner, ₹8 LPA |
| `suresh@aa` | 52, Bank Manager, ₹18 LPA |
