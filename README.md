# Mock Account Aggregator (AA) Server

A simple, ready-to-use Mock Account Aggregator server for testing and development of Financial Information User (FIU) applications.

---

## Overview

This mock server simulates India's Account Aggregator ecosystem, allowing you to test FIU applications without connecting to real financial institutions. It provides realistic financial data for multiple user personas and implements the core AA APIs.

---

## What This Server Provides

```
┌─────────────────────────────────────────────────────────────────────┐
│                    YOUR FIU APPLICATION                              │
│         Dashboard | Analytics | Insights | Recommendations           │
└─────────────────────────────────────────────────────────────────────┘
                                │
                        Calls these APIs
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    MOCK AA SERVER (This Repo)                        │
│                                                                      │
│   POST /Consent              →  Create consent request               │
│   GET  /Consent/handle/:id   →  Check consent status                 │
│   POST /FI/request           →  Request financial data               │
│   GET  /FI/fetch/:sessionId  →  Get financial data (Main API)        │
│   GET  /Heartbeat            →  Health check                         │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                                │
                        Returns mock data
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         MOCK DATA (JSON)                             │
│     Bank Accounts | Mutual Funds | Insurance | Transactions          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Features

- ✅ **5 Core AA APIs** - Complete consent and data flow
- ✅ **3 User Personas** - Young professional, business owner, pre-retiree
- ✅ **Multiple FI Types** - Deposits, mutual funds, insurance policies
- ✅ **Realistic Data** - Transaction history, holdings, policy details
- ✅ **Zero Configuration** - Works out of the box
- ✅ **Easy Integration** - Simple REST APIs

---

## Project Structure

```
mock-aa-server/
├── server.js                 # Main server file
├── package.json
├── data/
│   └── users/
│       ├── priya.json        # Young professional (27, ₹12 LPA)
│       ├── ramesh.json       # Small business owner (42, ₹8 LPA)
│       └── suresh.json       # Pre-retiree (52, ₹18 LPA)
└── README.md
```

---

## Quick Start

### Installation

```bash
git clone https://github.com/om-mapari/Mock-Account-Aggregator-Server-Hackathon.git
cd Mock-Account-Aggregator-Server-Hackathon
npm install
npm start
```

Server runs at `http://localhost:3001`

### Test the Server

```bash
# Health check
curl http://localhost:3001/Heartbeat
```

---

## Step 2: Create Server (server.js)

```javascript
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// ============================================
// IN-MEMORY STORAGE
// ============================================
const consents = new Map();
const sessions = new Map();

// ============================================
// MOCK USER DATA
// ============================================
const users = {
  'priya@aa': require('./data/users/priya.json'),
  'ramesh@aa': require('./data/users/ramesh.json'),
  'suresh@aa': require('./data/users/suresh.json')
};

// ============================================
// API 1: CREATE CONSENT
// ============================================
// FIU calls this to request user's consent for data access
app.post('/Consent', (req, res) => {
  const { ConsentDetail } = req.body;
  const consentHandle = uuidv4();
  const consentId = uuidv4();
  
  // Store consent (auto-approved for mock)
  consents.set(consentHandle, {
    consentId,
    customerId: ConsentDetail.Customer.id,
    fiTypes: ConsentDetail.fiTypes,
    dataRange: ConsentDetail.FIDataRange,
    status: 'READY',
    createdAt: new Date().toISOString()
  });
  
  res.json({
    ver: '1.0',
    timestamp: new Date().toISOString(),
    txnid: req.body.txnid || uuidv4(),
    Customer: ConsentDetail.Customer,
    ConsentHandle: consentHandle
  });
});

// ============================================
// API 2: CHECK CONSENT STATUS
// ============================================
// FIU polls this to check if user approved consent
app.get('/Consent/handle/:consentHandle', (req, res) => {
  const consent = consents.get(req.params.consentHandle);
  
  if (!consent) {
    return res.status(404).json({
      ver: '1.0',
      timestamp: new Date().toISOString(),
      errorCode: 'NotFound',
      errorMsg: 'Consent handle not found'
    });
  }
  
  res.json({
    ver: '1.0',
    timestamp: new Date().toISOString(),
    txnid: uuidv4(),
    ConsentHandle: req.params.consentHandle,
    ConsentStatus: {
      id: consent.consentId,
      status: consent.status
    }
  });
});

// ============================================
// API 3: REQUEST FINANCIAL INFORMATION
// ============================================
// FIU requests data fetch using approved consent
app.post('/FI/request', (req, res) => {
  const { Consent, FIDataRange } = req.body;
  const sessionId = uuidv4();
  
  // Find consent by ID
  let consentData = null;
  for (const [handle, data] of consents) {
    if (data.consentId === Consent.id) {
      consentData = data;
      break;
    }
  }
  
  if (!consentData) {
    return res.status(404).json({
      ver: '1.0',
      timestamp: new Date().toISOString(),
      errorCode: 'InvalidConsent',
      errorMsg: 'Consent not found or expired'
    });
  }
  
  // Create session for data fetch
  sessions.set(sessionId, {
    consentId: Consent.id,
    customerId: consentData.customerId,
    fiTypes: consentData.fiTypes,
    dataRange: FIDataRange || consentData.dataRange,
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  });
  
  res.json({
    ver: '1.0',
    timestamp: new Date().toISOString(),
    txnid: req.body.txnid || uuidv4(),
    consentId: Consent.id,
    sessionId: sessionId
  });
});

// ============================================
// API 4: FETCH FINANCIAL INFORMATION (MAIN API)
// ============================================
// FIU fetches actual financial data
app.get('/FI/fetch/:sessionId', (req, res) => {
  const session = sessions.get(req.params.sessionId);
  
  if (!session) {
    return res.status(404).json({
      ver: '1.0',
      timestamp: new Date().toISOString(),
      errorCode: 'InvalidSession',
      errorMsg: 'Session not found or expired'
    });
  }
  
  // Get user data
  const userData = users[session.customerId];
  
  if (!userData) {
    return res.status(404).json({
      ver: '1.0',
      timestamp: new Date().toISOString(),
      errorCode: 'UserNotFound',
      errorMsg: 'User data not found'
    });
  }
  
  // Filter FI data based on requested fiTypes
  const fiData = userData.FI.filter(fi => 
    session.fiTypes.includes(fi.fiType)
  );
  
  res.json({
    ver: '1.0',
    timestamp: new Date().toISOString(),
    txnid: uuidv4(),
    FI: fiData
  });
});

// ============================================
// API 5: HEARTBEAT (Health Check)
// ============================================
app.get('/Heartbeat', (req, res) => {
  res.json({
    ver: '1.0',
    timestamp: new Date().toISOString(),
    Status: 'UP'
  });
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Mock AA Server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  POST /Consent              - Create consent');
  console.log('  GET  /Consent/handle/:id   - Check consent status');
  console.log('  POST /FI/request           - Request FI data');
  console.log('  GET  /FI/fetch/:sessionId  - Fetch FI data');
  console.log('  GET  /Heartbeat            - Health check');
  console.log('\nAvailable users: priya@aa, ramesh@aa, suresh@aa');
});
```

---

## Step 3: Create Mock Data Files

The repository includes pre-configured mock data for three user personas. Below are the data structures:

### data/users/priya.json (Young Professional)

```json
{
  "userId": "priya@aa",
  "profile": {
    "name": "Priya Sharma",
    "age": 27,
    "occupation": "Software Engineer",
    "annualIncome": 1200000,
    "city": "Mumbai"
  },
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
            "dob": "1998-05-15",
            "mobile": "9876543210",
            "email": "priya.sharma@email.com",
            "pan": "ABCPS1234K"
          }]
        },
        "summary": {
          "currentBalance": 125000,
          "currency": "INR",
          "type": "SAVINGS",
          "branch": "Mumbai - Andheri",
          "ifscCode": "HDFC0001234",
          "openingDate": "2020-03-15",
          "status": "ACTIVE"
        },
        "transactions": [
          {
            "txnId": "TXN001",
            "type": "CREDIT",
            "mode": "NEFT",
            "amount": 100000,
            "currentBalance": 125000,
            "transactionTimestamp": "2025-01-01T10:30:00+05:30",
            "narration": "SALARY JAN 2025 - TECHCORP",
            "category": "SALARY"
          },
          {
            "txnId": "TXN002",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 2500,
            "currentBalance": 122500,
            "transactionTimestamp": "2025-01-02T19:45:00+05:30",
            "narration": "SWIGGY ORDER",
            "category": "FOOD_DELIVERY"
          },
          {
            "txnId": "TXN003",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 15000,
            "currentBalance": 107500,
            "transactionTimestamp": "2025-01-03T12:00:00+05:30",
            "narration": "RENT TRANSFER TO LANDLORD",
            "category": "RENT"
          },
          {
            "txnId": "TXN004",
            "type": "DEBIT",
            "mode": "AUTO_DEBIT",
            "amount": 5000,
            "currentBalance": 102500,
            "transactionTimestamp": "2025-01-05T09:00:00+05:30",
            "narration": "SIP - AXIS BLUECHIP FUND",
            "category": "INVESTMENT"
          },
          {
            "txnId": "TXN005",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 1800,
            "currentBalance": 100700,
            "transactionTimestamp": "2025-01-06T20:30:00+05:30",
            "narration": "ZOMATO ORDER",
            "category": "FOOD_DELIVERY"
          },
          {
            "txnId": "TXN006",
            "type": "DEBIT",
            "mode": "CARD",
            "amount": 3500,
            "currentBalance": 97200,
            "transactionTimestamp": "2025-01-07T15:00:00+05:30",
            "narration": "AMAZON SHOPPING",
            "category": "SHOPPING"
          },
          {
            "txnId": "TXN007",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 800,
            "currentBalance": 96400,
            "transactionTimestamp": "2025-01-08T08:00:00+05:30",
            "narration": "UBER RIDE",
            "category": "TRANSPORT"
          },
          {
            "txnId": "TXN008",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 450,
            "currentBalance": 95950,
            "transactionTimestamp": "2025-01-09T07:30:00+05:30",
            "narration": "STARBUCKS",
            "category": "FOOD_DELIVERY"
          },
          {
            "txnId": "TXN009",
            "type": "DEBIT",
            "mode": "AUTO_DEBIT",
            "amount": 499,
            "currentBalance": 95451,
            "transactionTimestamp": "2025-01-10T00:00:00+05:30",
            "narration": "NETFLIX SUBSCRIPTION",
            "category": "SUBSCRIPTION"
          },
          {
            "txnId": "TXN010",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 2200,
            "currentBalance": 93251,
            "transactionTimestamp": "2025-01-10T21:00:00+05:30",
            "narration": "DOMINOS PIZZA",
            "category": "FOOD_DELIVERY"
          }
        ]
      }
    },
    {
      "fipId": "CAMS-FIP",
      "fiType": "MUTUAL_FUNDS",
      "data": {
        "linkRefNumber": "MF-PRIYA-001",
        "maskedAccNumber": "XXXX5678",
        "profile": {
          "holders": [{
            "name": "Priya Sharma",
            "pan": "ABCPS1234K",
            "email": "priya.sharma@email.com"
          }]
        },
        "summary": {
          "investmentValue": 150000,
          "currentValue": 172500,
          "totalGain": 22500,
          "totalGainPercent": 15.0
        },
        "holdings": [
          {
            "schemeName": "Axis Bluechip Fund - Direct Growth",
            "amc": "Axis Mutual Fund",
            "schemeCode": "AXIS-BC-DG",
            "isin": "INF846K01EW2",
            "folioNo": "1234567890",
            "units": 150.25,
            "nav": 52.50,
            "currentValue": 78881.25,
            "investedValue": 70000,
            "gain": 8881.25,
            "gainPercent": 12.69,
            "schemeType": "EQUITY",
            "schemeCategory": "LARGE_CAP"
          },
          {
            "schemeName": "HDFC Mid-Cap Opportunities - Direct Growth",
            "amc": "HDFC Mutual Fund",
            "schemeCode": "HDFC-MCO-DG",
            "isin": "INF179K01BB8",
            "folioNo": "9876543210",
            "units": 85.50,
            "nav": 109.50,
            "currentValue": 93618.75,
            "investedValue": 80000,
            "gain": 13618.75,
            "gainPercent": 17.02,
            "schemeType": "EQUITY",
            "schemeCategory": "MID_CAP"
          }
        ],
        "transactions": [
          {
            "txnId": "MF-TXN001",
            "schemeName": "Axis Bluechip Fund - Direct Growth",
            "type": "BUY",
            "amount": 5000,
            "units": 10.05,
            "nav": 49.75,
            "transactionDate": "2025-01-05",
            "mode": "SIP"
          },
          {
            "txnId": "MF-TXN002",
            "schemeName": "HDFC Mid-Cap Opportunities - Direct Growth",
            "type": "BUY",
            "amount": 5000,
            "units": 4.85,
            "nav": 103.09,
            "transactionDate": "2025-01-10",
            "mode": "SIP"
          }
        ]
      }
    },
    {
      "fipId": "ICICI-INS-FIP",
      "fiType": "INSURANCE_POLICIES",
      "data": {
        "linkRefNumber": "INS-PRIYA-001",
        "maskedAccNumber": "XXXX9012",
        "profile": {
          "holders": [{
            "name": "Priya Sharma",
            "dob": "1998-05-15",
            "pan": "ABCPS1234K",
            "nominee": "Rajesh Sharma (Father)"
          }]
        },
        "policies": [
          {
            "policyName": "ICICI Pru iProtect Smart",
            "policyNumber": "POL123456789",
            "policyType": "TERM_LIFE",
            "sumAssured": 5000000,
            "coverAmount": 5000000,
            "premiumAmount": 8500,
            "premiumFrequency": "YEARLY",
            "policyStartDate": "2023-06-15",
            "policyEndDate": "2058-06-15",
            "status": "ACTIVE"
          },
          {
            "policyName": "Star Health Insurance",
            "policyNumber": "HEALTH987654",
            "policyType": "HEALTH",
            "sumAssured": 500000,
            "coverAmount": 500000,
            "premiumAmount": 12000,
            "premiumFrequency": "YEARLY",
            "policyStartDate": "2024-01-01",
            "policyEndDate": "2025-01-01",
            "status": "ACTIVE"
          }
        ]
      }
    }
  ]
}
```


### data/users/ramesh.json (Small Business Owner)

```json
{
  "userId": "ramesh@aa",
  "profile": {
    "name": "Ramesh Gupta",
    "age": 42,
    "occupation": "Kirana Store Owner",
    "annualIncome": 800000,
    "city": "Indore"
  },
  "FI": [
    {
      "fipId": "SBI-FIP",
      "fiType": "DEPOSIT",
      "data": {
        "linkRefNumber": "SBI-CUR-001",
        "maskedAccNumber": "XXXX4567",
        "profile": {
          "holders": [{
            "name": "Ramesh Gupta",
            "dob": "1983-08-20",
            "mobile": "9123456780",
            "pan": "BGHPG5678K"
          }]
        },
        "summary": {
          "currentBalance": 85000,
          "currency": "INR",
          "type": "CURRENT",
          "branch": "Indore - Vijay Nagar",
          "ifscCode": "SBIN0001234",
          "status": "ACTIVE"
        },
        "transactions": [
          {
            "txnId": "TXN001",
            "type": "CREDIT",
            "mode": "CASH",
            "amount": 45000,
            "currentBalance": 85000,
            "transactionTimestamp": "2025-01-02T18:00:00+05:30",
            "narration": "CASH DEPOSIT - DAILY SALES",
            "category": "BUSINESS_INCOME"
          },
          {
            "txnId": "TXN002",
            "type": "DEBIT",
            "mode": "NEFT",
            "amount": 35000,
            "currentBalance": 50000,
            "transactionTimestamp": "2025-01-03T10:00:00+05:30",
            "narration": "SUPPLIER PAYMENT - WHOLESALE",
            "category": "BUSINESS_EXPENSE"
          },
          {
            "txnId": "TXN003",
            "type": "CREDIT",
            "mode": "UPI",
            "amount": 12000,
            "currentBalance": 62000,
            "transactionTimestamp": "2025-01-04T20:00:00+05:30",
            "narration": "UPI COLLECTION - CUSTOMERS",
            "category": "BUSINESS_INCOME"
          },
          {
            "txnId": "TXN004",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 5000,
            "currentBalance": 57000,
            "transactionTimestamp": "2025-01-05T12:00:00+05:30",
            "narration": "ELECTRICITY BILL - SHOP",
            "category": "UTILITIES"
          },
          {
            "txnId": "TXN005",
            "type": "CREDIT",
            "mode": "CASH",
            "amount": 38000,
            "currentBalance": 95000,
            "transactionTimestamp": "2025-01-06T19:00:00+05:30",
            "narration": "CASH DEPOSIT - WEEKEND SALES",
            "category": "BUSINESS_INCOME"
          },
          {
            "txnId": "TXN006",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 8000,
            "currentBalance": 87000,
            "transactionTimestamp": "2025-01-07T11:00:00+05:30",
            "narration": "SCHOOL FEES - SON",
            "category": "EDUCATION"
          }
        ]
      }
    },
    {
      "fipId": "SBI-FIP",
      "fiType": "DEPOSIT",
      "data": {
        "linkRefNumber": "SBI-SAV-002",
        "maskedAccNumber": "XXXX8901",
        "profile": {
          "holders": [{
            "name": "Ramesh Gupta",
            "pan": "BGHPG5678K"
          }]
        },
        "summary": {
          "currentBalance": 220000,
          "currency": "INR",
          "type": "SAVINGS",
          "branch": "Indore - Vijay Nagar",
          "ifscCode": "SBIN0001234",
          "status": "ACTIVE"
        },
        "transactions": [
          {
            "txnId": "TXN001",
            "type": "CREDIT",
            "mode": "NEFT",
            "amount": 30000,
            "currentBalance": 220000,
            "transactionTimestamp": "2025-01-01T10:00:00+05:30",
            "narration": "TRANSFER FROM CURRENT ACCOUNT",
            "category": "SELF_TRANSFER"
          }
        ]
      }
    },
    {
      "fipId": "LIC-FIP",
      "fiType": "INSURANCE_POLICIES",
      "data": {
        "linkRefNumber": "INS-RAMESH-001",
        "maskedAccNumber": "XXXX3456",
        "profile": {
          "holders": [{
            "name": "Ramesh Gupta",
            "nominee": "Sunita Gupta (Wife)"
          }]
        },
        "policies": [
          {
            "policyName": "LIC Jeevan Anand",
            "policyNumber": "LIC456789012",
            "policyType": "ENDOWMENT",
            "sumAssured": 1000000,
            "premiumAmount": 25000,
            "premiumFrequency": "YEARLY",
            "policyStartDate": "2015-04-01",
            "policyEndDate": "2035-04-01",
            "status": "ACTIVE"
          }
        ]
      }
    }
  ]
}
```

### data/users/suresh.json (Pre-Retiree)

```json
{
  "userId": "suresh@aa",
  "profile": {
    "name": "Suresh Iyer",
    "age": 52,
    "occupation": "Bank Manager",
    "annualIncome": 1800000,
    "city": "Chennai"
  },
  "FI": [
    {
      "fipId": "SBI-FIP",
      "fiType": "DEPOSIT",
      "data": {
        "linkRefNumber": "SBI-SAV-003",
        "maskedAccNumber": "XXXX7890",
        "profile": {
          "holders": [{
            "name": "Suresh Iyer",
            "dob": "1973-11-10",
            "mobile": "9445678901",
            "pan": "ATYPI4567L"
          }]
        },
        "summary": {
          "currentBalance": 450000,
          "currency": "INR",
          "type": "SAVINGS",
          "branch": "Chennai - T Nagar",
          "ifscCode": "SBIN0005678",
          "status": "ACTIVE"
        },
        "transactions": [
          {
            "txnId": "TXN001",
            "type": "CREDIT",
            "mode": "NEFT",
            "amount": 150000,
            "currentBalance": 450000,
            "transactionTimestamp": "2025-01-01T10:00:00+05:30",
            "narration": "SALARY JAN 2025 - SBI",
            "category": "SALARY"
          },
          {
            "txnId": "TXN002",
            "type": "DEBIT",
            "mode": "AUTO_DEBIT",
            "amount": 25000,
            "currentBalance": 425000,
            "transactionTimestamp": "2025-01-05T09:00:00+05:30",
            "narration": "NPS CONTRIBUTION",
            "category": "INVESTMENT"
          },
          {
            "txnId": "TXN003",
            "type": "DEBIT",
            "mode": "AUTO_DEBIT",
            "amount": 15000,
            "currentBalance": 410000,
            "transactionTimestamp": "2025-01-05T09:00:00+05:30",
            "narration": "PPF CONTRIBUTION",
            "category": "INVESTMENT"
          },
          {
            "txnId": "TXN004",
            "type": "DEBIT",
            "mode": "UPI",
            "amount": 8000,
            "currentBalance": 402000,
            "transactionTimestamp": "2025-01-06T12:00:00+05:30",
            "narration": "MEDICAL EXPENSES - PARENTS",
            "category": "MEDICAL"
          }
        ]
      }
    },
    {
      "fipId": "CAMS-FIP",
      "fiType": "MUTUAL_FUNDS",
      "data": {
        "linkRefNumber": "MF-SURESH-001",
        "maskedAccNumber": "XXXX2345",
        "profile": {
          "holders": [{
            "name": "Suresh Iyer",
            "pan": "ATYPI4567L"
          }]
        },
        "summary": {
          "investmentValue": 2500000,
          "currentValue": 3200000,
          "totalGain": 700000,
          "totalGainPercent": 28.0
        },
        "holdings": [
          {
            "schemeName": "HDFC Balanced Advantage Fund - Direct",
            "amc": "HDFC Mutual Fund",
            "folioNo": "1122334455",
            "units": 5000,
            "nav": 320.50,
            "currentValue": 1602500,
            "investedValue": 1200000,
            "gain": 402500,
            "gainPercent": 33.54,
            "schemeType": "HYBRID",
            "schemeCategory": "BALANCED_ADVANTAGE"
          },
          {
            "schemeName": "SBI Magnum Gilt Fund - Direct",
            "amc": "SBI Mutual Fund",
            "folioNo": "5566778899",
            "units": 25000,
            "nav": 63.90,
            "currentValue": 1597500,
            "investedValue": 1300000,
            "gain": 297500,
            "gainPercent": 22.88,
            "schemeType": "DEBT",
            "schemeCategory": "GILT"
          }
        ]
      }
    },
    {
      "fipId": "MULTIPLE",
      "fiType": "INSURANCE_POLICIES",
      "data": {
        "linkRefNumber": "INS-SURESH-001",
        "maskedAccNumber": "XXXX6789",
        "profile": {
          "holders": [{
            "name": "Suresh Iyer",
            "nominee": "Lakshmi Iyer (Wife)"
          }]
        },
        "policies": [
          {
            "policyName": "LIC Jeevan Umang",
            "policyNumber": "LIC789012345",
            "policyType": "WHOLE_LIFE",
            "sumAssured": 2500000,
            "premiumAmount": 75000,
            "premiumFrequency": "YEARLY",
            "policyStartDate": "2010-01-01",
            "status": "ACTIVE"
          },
          {
            "policyName": "Star Health Senior Citizen",
            "policyNumber": "HEALTH123456",
            "policyType": "HEALTH",
            "sumAssured": 1000000,
            "premiumAmount": 35000,
            "premiumFrequency": "YEARLY",
            "policyStartDate": "2024-01-01",
            "policyEndDate": "2025-01-01",
            "status": "ACTIVE"
          }
        ]
      }
    }
  ]
}
```

---

## Step 4: Run the Server

```bash
npm start
# or
node server.js
```

Output:
```
Mock AA Server running on http://localhost:3001

Available endpoints:
  POST /Consent              - Create consent
  GET  /Consent/handle/:id   - Check consent status
  POST /FI/request           - Request FI data
  GET  /FI/fetch/:sessionId  - Fetch FI data
  GET  /Heartbeat            - Health check

Available users: priya@aa, ramesh@aa, suresh@aa
```

---

## Testing the APIs

### Test 1: Health Check
```bash
curl http://localhost:3001/Heartbeat
```

### Test 2: Complete AA Flow
```bash
# 1. Create Consent
curl -X POST http://localhost:3001/Consent \
  -H "Content-Type: application/json" \
  -d '{
    "ver": "1.0",
    "txnid": "txn-001",
    "ConsentDetail": {
      "Customer": {"id": "priya@aa"},
      "fiTypes": ["DEPOSIT", "MUTUAL_FUNDS", "INSURANCE_POLICIES"],
      "FIDataRange": {
        "from": "2024-07-01T00:00:00Z",
        "to": "2025-01-15T00:00:00Z"
      }
    }
  }'

# Response: {"ConsentHandle": "abc-123-xyz", ...}

# 2. Check Consent Status
curl http://localhost:3001/Consent/handle/abc-123-xyz

# Response: {"ConsentStatus": {"id": "consent-id-456", "status": "READY"}}

# 3. Request FI Data
curl -X POST http://localhost:3001/FI/request \
  -H "Content-Type: application/json" \
  -d '{
    "ver": "1.0",
    "txnid": "txn-002",
    "Consent": {"id": "consent-id-456"},
    "FIDataRange": {
      "from": "2024-07-01T00:00:00Z",
      "to": "2025-01-15T00:00:00Z"
    }
  }'

# Response: {"sessionId": "session-789", ...}

# 4. Fetch Financial Data
curl http://localhost:3001/FI/fetch/session-789

# Response: Full financial data (deposits, MFs, insurance)
```

---

## Integration Examples

### JavaScript/Node.js

```javascript
const AA_BASE_URL = 'http://localhost:3001';

async function fetchUserFinancialData(customerId) {
  // Step 1: Create Consent
  const consentRes = await fetch(`${AA_BASE_URL}/Consent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ver: '1.0',
      txnid: `txn-${Date.now()}`,
      ConsentDetail: {
        Customer: { id: customerId },
        fiTypes: ['DEPOSIT', 'MUTUAL_FUNDS', 'INSURANCE_POLICIES'],
        FIDataRange: {
          from: '2024-07-01T00:00:00Z',
          to: new Date().toISOString()
        }
      }
    })
  });
  const { ConsentHandle } = await consentRes.json();
  
  // Step 2: Check Consent Status
  const statusRes = await fetch(`${AA_BASE_URL}/Consent/handle/${ConsentHandle}`);
  const { ConsentStatus } = await statusRes.json();
  
  if (ConsentStatus.status !== 'READY') {
    throw new Error('Consent not approved');
  }
  
  // Step 3: Request FI Data
  const fiReqRes = await fetch(`${AA_BASE_URL}/FI/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ver: '1.0',
      txnid: `txn-${Date.now()}`,
      Consent: { id: ConsentStatus.id }
    })
  });
  const { sessionId } = await fiReqRes.json();
  
  // Step 4: Fetch Financial Data
  const fiDataRes = await fetch(`${AA_BASE_URL}/FI/fetch/${sessionId}`);
  const { FI } = await fiDataRes.json();
  
  return FI;
}

// Usage
fetchUserFinancialData('priya@aa')
  .then(data => {
    console.log('Deposits:', data.filter(fi => fi.fiType === 'DEPOSIT'));
    console.log('Mutual Funds:', data.filter(fi => fi.fiType === 'MUTUAL_FUNDS'));
    console.log('Insurance:', data.filter(fi => fi.fiType === 'INSURANCE_POLICIES'));
  });
```

### Python Example

```python
import requests
from datetime import datetime

AA_BASE_URL = 'http://localhost:3001'

def fetch_user_financial_data(customer_id):
    # Step 1: Create Consent
    consent_res = requests.post(f'{AA_BASE_URL}/Consent', json={
        'ver': '1.0',
        'txnid': f'txn-{datetime.now().timestamp()}',
        'ConsentDetail': {
            'Customer': {'id': customer_id},
            'fiTypes': ['DEPOSIT', 'MUTUAL_FUNDS', 'INSURANCE_POLICIES'],
            'FIDataRange': {
                'from': '2024-07-01T00:00:00Z',
                'to': datetime.now().isoformat() + 'Z'
            }
        }
    })
    consent_handle = consent_res.json()['ConsentHandle']
    
    # Step 2: Check Consent Status
    status_res = requests.get(f'{AA_BASE_URL}/Consent/handle/{consent_handle}')
    consent_status = status_res.json()['ConsentStatus']
    
    # Step 3: Request FI Data
    fi_req_res = requests.post(f'{AA_BASE_URL}/FI/request', json={
        'ver': '1.0',
        'txnid': f'txn-{datetime.now().timestamp()}',
        'Consent': {'id': consent_status['id']}
    })
    session_id = fi_req_res.json()['sessionId']
    
    # Step 4: Fetch Financial Data
    fi_data_res = requests.get(f'{AA_BASE_URL}/FI/fetch/{session_id}')
    return fi_data_res.json()['FI']

# Usage
data = fetch_user_financial_data('priya@aa')
print(data)
```

---

## FI Types Reference

| FI Type | Description | Use For |
|---------|-------------|---------|
| `DEPOSIT` | Bank Savings/Current Account | Cash flow analysis, spending patterns |
| `MUTUAL_FUNDS` | MF Holdings & Transactions | Investment tracking, portfolio analysis |
| `INSURANCE_POLICIES` | Life/Health Insurance | Insurance gap analysis |
| `TERM_DEPOSIT` | Fixed Deposits | Net worth calculation |
| `NPS` | National Pension System | Retirement planning |
| `EPF` | Employee Provident Fund | Retirement corpus |

---

## Transaction Categories

Use these categories for AI analysis:

| Category | Examples |
|----------|----------|
| `SALARY` | Monthly salary credits |
| `FOOD_DELIVERY` | Swiggy, Zomato, Dominos |
| `RENT` | Monthly rent payments |
| `INVESTMENT` | SIP, lumpsum investments |
| `SHOPPING` | Amazon, Flipkart |
| `TRANSPORT` | Uber, Ola, fuel |
| `UTILITIES` | Electricity, water, gas |
| `SUBSCRIPTION` | Netflix, Spotify |
| `MEDICAL` | Hospital, pharmacy |
| `EDUCATION` | School fees, courses |
| `BUSINESS_INCOME` | Business revenue |
| `BUSINESS_EXPENSE` | Supplier payments |

---

## Use Cases

This mock server is perfect for:

- 🏗️ **Prototyping** - Build FIU applications without real AA integration
- 🧪 **Testing** - Test your application logic with realistic data
- 📚 **Learning** - Understand AA ecosystem and data structures
- 🎓 **Hackathons** - Quick setup for financial app development
- 🔬 **Experimentation** - Try different financial analysis algorithms

---

## Contributing

Contributions are welcome! Feel free to:
- Add more user personas
- Expand FI types (NPS, EPF, Securities)
- Improve data realism
- Add more transaction categories
- Enhance API features

---

## License

MIT License - feel free to use this in your projects!

---

## Resources

- [ReBIT AA Specifications](https://api.rebit.org.in)
- [Sahamati (AA Ecosystem)](https://sahamati.org.in)
- [Account Aggregator Framework](https://www.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=3142)

---

*Built for developers building the future of Open Banking in India 🇮🇳*
