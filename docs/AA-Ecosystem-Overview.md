# Account Aggregator Ecosystem Overview

A comprehensive guide to understanding the Account Aggregator framework for building your Financial Health Engine.

---

## What is Account Aggregator?

Account Aggregator (AA) is a **consent manager** for customers that manages financial information data flows. It's a digital public good (like UPI) that enables secure, consented sharing of financial data.

**Key Point**: AA doesn't store data and doesn't have access to any data. It acts as a **"blind postman"** - it runs on customer consent, gets encrypted data from the data custodian, and delivers it to the requesting entity. AA cannot see or read the data.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CUSTOMER (You & Me)                          │
│                    Controls consent, owns the data                   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                              Gives Consent
                                    │
                                    ▼
┌─────────────┐         ┌─────────────────────┐         ┌─────────────┐
│     FIP     │◄───────►│  ACCOUNT AGGREGATOR │◄───────►│     FIU     │
│  (Data      │         │   (Consent Manager) │         │  (Data      │
│   Holder)   │         │                     │         │   User)     │
│             │         │   • Data Blind      │         │             │
│  Banks      │         │   • Encrypted Flow  │         │  Lenders    │
│  MF Houses  │         │   • Real-time       │         │  Wealth Mgmt│
│  Insurance  │         │   • Interoperable   │         │  PFM Apps   │
└─────────────┘         └─────────────────────┘         └─────────────┘
```

---

## Key Stakeholders

### 1. Customer (Most Important!)
The entire regulation is centered around the customer's interest.

- **Who**: Any person (you, me, everyone)
- **Role**: Controls what data to share, with whom, and for how long
- **Power**: Can approve, reject, or revoke consent anytime
- **Definition**: A person who enters into a contractual agreement with the AA to avail its services

### 2. FIP (Financial Information Provider)
Entities that are **custodians of customer data**.

- **Who**: Any entity holding customer financial data
- **Examples**:
  - Banks (Savings, Current accounts)
  - NBFCs
  - Asset Management Companies (Mutual Funds)
  - Depositories & Depository Participants
  - Insurance Companies & Repositories
  - Pension Funds (NPS)
  - GST Platform
- **Regulated by**: RBI, SEBI, IRDAI, PFRDA

### 3. FIU (Financial Information User)
Entities that **use customer data to provide services**.

- **Who**: Any entity regulated by the four regulators that needs customer data
- **Examples**:
  - Lenders (for credit decisions)
  - Wealth Management platforms
  - Personal Finance Management (PFM) apps
  - Robo-advisors
  - **Your Financial Health Engine!**
- **Requirement**: Must use data only for purposes allowed under their license

### 4. AA (Account Aggregator)
The **consent manager** in the middle.

- **Role**: Facilitates consented data sharing
- **Key Properties**:
  - **Data Blind**: Cannot see or access the actual data
  - **Encrypted**: Data flows in encrypted form
  - **Real-time**: Instant data transfer
  - **Interoperable**: Works across all FIPs and FIUs
- **Examples**: Finvu, OneMoney, CAMS Finserv, Anumati

### 5. TSP (Technology Service Provider)
Technical layer that connects FIPs and FIUs to the AA ecosystem.

- **Role**: Develops foundation modules for integration
- **Why needed**: FIPs and FIUs cannot directly communicate with AA - they need a technology layer

---

## The Four Regulators

| Regulator | Full Name | Regulates |
|-----------|-----------|-----------|
| **RBI** | Reserve Bank of India | Banks, NBFCs, AAs |
| **SEBI** | Securities and Exchange Board of India | Mutual Funds, Brokers |
| **IRDAI** | Insurance Regulatory and Development Authority | Insurance Companies |
| **PFRDA** | Pension Fund Regulatory and Development Authority | Pension Funds (NPS) |

---

## Two Independent Life Cycles

The AA journey is divided into **two independent life cycles**:

### 1. Consent Life Cycle
Getting permission to access data.

```
┌──────────────────────────────────────────────────────────────────┐
│                     CONSENT LIFE CYCLE                            │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  1. FIU initiates consent request                                │
│           │                                                       │
│           ▼                                                       │
│  2. User redirected to AA app (sign in/sign up)                  │
│           │                                                       │
│           ▼                                                       │
│  3. Account Discovery (AA finds user's accounts at FIPs)         │
│           │                                                       │
│           ▼                                                       │
│  4. Account Linking (User selects accounts, OTP verification)    │
│           │                                                       │
│           ▼                                                       │
│  5. User reviews consent details:                                │
│      • Purpose of data collection                                │
│      • What data is being collected                              │
│      • Frequency (one-time or periodic)                          │
│      • Data period                                               │
│      • Who will receive it                                       │
│      • How long FIU will keep it                                 │
│           │                                                       │
│           ▼                                                       │
│  6. User APPROVES or REJECTS consent                             │
│           │                                                       │
│           ▼                                                       │
│  7. Notification sent to FIU                                     │
│           │                                                       │
│           ▼                                                       │
│  8. FIU downloads consent artifact (if approved)                 │
│                                                                   │
│  OUTPUT: Consent Artifact (digitally signed approval)            │
└──────────────────────────────────────────────────────────────────┘
```

### 2. Data Life Cycle
Actually fetching the data (no UI involved - pure API communication).

```
┌──────────────────────────────────────────────────────────────────┐
│                      DATA LIFE CYCLE                              │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  INPUT: Consent Artifact from Consent Life Cycle                 │
│           │                                                       │
│           ▼                                                       │
│  1. FIU makes FI Request to AA (with consent artifact)           │
│           │                                                       │
│           ▼                                                       │
│  2. AA forwards request to FIP                                   │
│           │                                                       │
│           ▼                                                       │
│  3. FIP fetches data from core systems (e.g., CBS for banks)     │
│           │                                                       │
│           ▼                                                       │
│  4. FIP encrypts data and sends FI Notification to AA            │
│           │                                                       │
│           ▼                                                       │
│  5. AA forwards notification to FIU ("data ready")               │
│           │                                                       │
│           ▼                                                       │
│  6. FIU calls FI Fetch API to download encrypted data            │
│           │                                                       │
│           ▼                                                       │
│  7. FIU decrypts data using private key                          │
│                                                                   │
│  OUTPUT: Decrypted Financial Data                                │
└──────────────────────────────────────────────────────────────────┘
```

---

## How AA is Data Blind (Encryption)

The encryption ensures AA can never see the data:

```
┌─────────────┐                                      ┌─────────────┐
│     FIU     │                                      │     FIP     │
├─────────────┤                                      ├─────────────┤
│ Generates:  │                                      │ Generates:  │
│ • Public Key│         ┌─────────────┐              │ • Public Key│
│ • Private   │◄───────►│     AA      │◄────────────►│ • Private   │
│   Key       │         │             │              │   Key       │
│             │         │ Only sees   │              │             │
│ Shares:     │         │ encrypted   │              │ Uses FIU's  │
│ Public Key  │────────►│ data blobs  │◄─────────────│ Public Key  │
│ + Nonce     │         │             │              │ to encrypt  │
│             │         └─────────────┘              │             │
│ Can decrypt │                                      │             │
│ (has private│                                      │             │
│  key)       │                                      │             │
└─────────────┘                                      └─────────────┘
```

**Key Points**:
- FIU generates its own public/private key pair for every FI request
- FIP uses FIU's public key to encrypt the data
- Only FIU can decrypt (has the private key)
- AA only sees encrypted blobs - completely data blind

---

## Why Account Aggregator? (The Problem It Solves)

### Before AA (Broken Digital Journey)
```
Customer wants loan → Bank asks for bank statement →

Option 1: Go to net banking (5-6 minutes)
          → Enter user ID, password
          → Download PDF
          → Upload to lender's portal

Option 2: Find old statement on device
          → Upload to lender

Option 3: Take printout
          → Give physical copy

Problems:
• Broken digital journey
• Time consuming (5-10 minutes)
• PDF needs to be parsed by lender
• Costly for FIU
• Fraud risk (fake statements)
```

### With AA (Seamless Digital Journey)
```
Customer wants loan → Bank asks for bank statement →

→ Customer enters mobile number
→ Selects Account Aggregator
→ OTP verification
→ Selects accounts to share
→ Approves consent
→ Data shared in real-time (seconds!)

Benefits:
• Continuous digital journey
• Real-time (seconds, not minutes)
• Electronic data (no PDF parsing)
• Fraction of the cost
• Zero fraud (data from source)
• Customer in control
```

---

## Financial Information (FI) Types

### Currently Live
| FI Type | Description | Data Available |
|---------|-------------|----------------|
| **DEPOSIT** | Savings & Current Accounts | Profile, Summary, Transactions |

### Coming Soon
| FI Type | Description |
|---------|-------------|
| MUTUAL_FUNDS | MF Holdings |
| INSURANCE_POLICIES | Life, Health, Motor |
| TERM_DEPOSIT | Fixed Deposits |
| RECURRING_DEPOSIT | RDs |
| NPS | National Pension System |
| EPF | Employee Provident Fund |
| EQUITIES | Stock Holdings |
| GST | Tax Data |
| PPF | Public Provident Fund |
| ULIP | Unit Linked Insurance |

### Data Structure (Deposit Account Example)

```
DEPOSIT Account Data
├── Profile
│   ├── Name
│   ├── Date of Birth
│   ├── Mobile
│   ├── Email
│   ├── PAN
│   ├── Address
│   └── CKYC Compliance
│
├── Summary
│   ├── Current Balance
│   ├── Available Balance
│   ├── IFSC Code
│   ├── Branch
│   ├── Opening Date
│   ├── Account Status (Active/Inactive)
│   └── Account Type (Savings/Current)
│
└── Transactions[]
    ├── Transaction ID
    ├── Amount
    ├── Type (Credit/Debit)
    ├── Mode (UPI/NEFT/IMPS/ATM/Cash)
    ├── Timestamp
    ├── Balance After Transaction
    ├── Narration
    └── Reference Number
```

---

## API Flow Summary

### Consent Life Cycle APIs

| Step | API | Called By | Provided By |
|------|-----|-----------|-------------|
| 1 | `POST /Consent` | FIU | AA |
| 2 | `POST /Accounts/discover` | AA | FIP |
| 3 | `POST /Accounts/link` | AA | FIP |
| 4 | `POST /Accounts/link/verify` | AA | FIP |
| 5 | `POST /Consent/Notification` | AA | FIU |
| 6 | `GET /Consent/{consentId}` | FIU | AA |

### Data Life Cycle APIs

| Step | API | Called By | Provided By |
|------|-----|-----------|-------------|
| 1 | `POST /FI/request` | FIU | AA |
| 2 | `POST /FI/request` | AA | FIP |
| 3 | `POST /FI/Notification` | FIP | AA |
| 4 | `POST /FI/Notification` | AA | FIU |
| 5 | `GET /FI/fetch/{sessionId}` | FIU | AA |
| 6 | `GET /FI/fetch/{sessionId}` | AA | FIP |

---

## For Your Hackathon

You are building an **FIU** (Financial Information User) - the Financial Health Engine.

### What You Need to Do:
1. **Discover accounts** - Find user's accounts by mobile number
2. **Link accounts** - Verify ownership via OTP
3. **Get consent** - Request permission to access data
4. **Fetch data** - Get financial information
5. **Analyze** - Use AI/ML to generate insights
6. **Recommend** - Provide personalized guidance

### What the Mock AA Does for You:
- Simulates the entire AA ecosystem
- Auto-approves consents (no real user approval needed)
- Returns realistic mock data
- OTP is always `123456`

**Focus your energy on steps 5 & 6 - that's where the innovation happens!**

---

## Useful Links

- [ReBIT API Specifications](https://api.rebit.org.in) - Official AA API specs
- [Sahamati](https://sahamati.org.in) - AA ecosystem body
- [FI Type Schemas](https://api.rebit.org.in/schema) - Data structure definitions

---

## Key Takeaways

1. **Customer is central** - They control their data
2. **AA is data blind** - Cannot see the actual data
3. **Real-time & Electronic** - No more PDF uploads
4. **Two life cycles** - Consent (with UI) + Data (API only)
5. **Encrypted end-to-end** - Only FIU can decrypt
6. **Interoperable** - Works across all banks and institutions
