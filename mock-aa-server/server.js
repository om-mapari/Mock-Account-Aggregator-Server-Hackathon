const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory storage
const consents = new Map();
const sessions = new Map();
const linkingRequests = new Map();
const linkedAccounts = new Map();

// Mock OTP (always 123456 for testing)
const MOCK_OTP = '123456';

// Load mock user data
const users = {
    'priya@aa': require('./data/users/priya.json'),
    'ramesh@aa': require('./data/users/ramesh.json'),
    'suresh@aa': require('./data/users/suresh.json')
};

// Mobile to user mapping
const mobileToUser = {
    '9876543210': 'priya@aa',
    '9123456780': 'ramesh@aa',
    '9445678901': 'suresh@aa'
};

// ============================================
// ACCOUNT DISCOVERY & LINKING APIs
// ============================================

// API: DISCOVER ACCOUNTS
// POST /Accounts/discover
// Find accounts by mobile number
app.post('/Accounts/discover', (req, res) => {
    const { mobile } = req.body;

    const userId = mobileToUser[mobile];
    if (!userId) {
        return res.status(404).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'NotFound',
            errorMsg: 'No accounts found for this mobile number'
        });
    }

    const userData = users[userId];
    const discoveredAccounts = userData.FI.map(fi => ({
        fiType: fi.fiType,
        fipId: fi.fipId,
        maskedAccNumber: fi.data.maskedAccNumber,
        accType: fi.data.summary?.type || fi.fiType,
        linkRefNumber: fi.data.linkRefNumber,
        status: linkedAccounts.has(fi.data.linkRefNumber) ? 'LINKED' : 'DISCOVERED'
    }));

    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        txnid: req.body.txnid || uuidv4(),
        DiscoveredAccounts: discoveredAccounts
    });
});

// API: INITIATE ACCOUNT LINKING
// POST /Accounts/link
// Sends OTP to user (mock: OTP is always 123456)
app.post('/Accounts/link', (req, res) => {
    const { linkRefNumber, mobile } = req.body;
    const refNumber = uuidv4();

    // Store linking request
    linkingRequests.set(refNumber, {
        linkRefNumber,
        mobile,
        status: 'PENDING',
        createdAt: new Date().toISOString()
    });

    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        txnid: req.body.txnid || uuidv4(),
        RefNumber: refNumber,
        message: 'OTP sent to registered mobile number',
        hint: 'Mock OTP is: 123456'
    });
});

// API: VERIFY OTP & COMPLETE LINKING
// POST /Accounts/link/verify
// Verify OTP and link account
app.post('/Accounts/link/verify', (req, res) => {
    const { refNumber, otp } = req.body;

    const linkRequest = linkingRequests.get(refNumber);
    if (!linkRequest) {
        return res.status(404).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'InvalidRefNumber',
            errorMsg: 'Linking request not found'
        });
    }

    if (otp !== MOCK_OTP) {
        return res.status(400).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'InvalidOTP',
            errorMsg: 'Invalid OTP. Hint: Use 123456'
        });
    }

    // Mark account as linked
    linkedAccounts.set(linkRequest.linkRefNumber, {
        linkedAt: new Date().toISOString(),
        mobile: linkRequest.mobile
    });

    linkRequest.status = 'LINKED';

    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        txnid: req.body.txnid || uuidv4(),
        linkRefNumber: linkRequest.linkRefNumber,
        status: 'LINKED',
        message: 'Account linked successfully'
    });
});

// API: GET LINKED ACCOUNTS
// GET /Accounts/linked/:mobile
app.get('/Accounts/linked/:mobile', (req, res) => {
    const userId = mobileToUser[req.params.mobile];
    if (!userId) {
        return res.status(404).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'NotFound',
            errorMsg: 'User not found'
        });
    }

    const userData = users[userId];
    const accounts = userData.FI
        .filter(fi => linkedAccounts.has(fi.data.linkRefNumber))
        .map(fi => ({
            fiType: fi.fiType,
            fipId: fi.fipId,
            maskedAccNumber: fi.data.maskedAccNumber,
            linkRefNumber: fi.data.linkRefNumber,
            linkedAt: linkedAccounts.get(fi.data.linkRefNumber).linkedAt
        }));

    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        LinkedAccounts: accounts
    });
});

// ============================================
// CONSENT APIs
// ============================================

// API 1: CREATE CONSENT
// POST /Consent
// ============================================
app.post('/Consent', (req, res) => {
    const { ConsentDetail } = req.body;
    const consentHandle = uuidv4();
    const consentId = uuidv4();

    consents.set(consentHandle, {
        consentId,
        customerId: ConsentDetail.Customer.id,
        fiTypes: ConsentDetail.fiTypes || ['DEPOSIT', 'MUTUAL_FUNDS', 'INSURANCE_POLICIES'],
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
// GET /Consent/handle/:consentHandle
// ============================================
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
// POST /FI/request
// ============================================
app.post('/FI/request', (req, res) => {
    const { Consent, FIDataRange } = req.body;
    const sessionId = uuidv4();

    // Find consent by ID
    let consentData = null;
    for (const [, data] of consents) {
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
            errorMsg: 'Consent not found'
        });
    }

    sessions.set(sessionId, {
        consentId: Consent.id,
        customerId: consentData.customerId,
        fiTypes: consentData.fiTypes,
        dataRange: FIDataRange || consentData.dataRange,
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
// API 4: FETCH FINANCIAL INFORMATION
// GET /FI/fetch/:sessionId
// ============================================
app.get('/FI/fetch/:sessionId', (req, res) => {
    const session = sessions.get(req.params.sessionId);

    if (!session) {
        return res.status(404).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'InvalidSession',
            errorMsg: 'Session not found'
        });
    }

    const userData = users[session.customerId];

    if (!userData) {
        return res.status(404).json({
            ver: '1.0',
            timestamp: new Date().toISOString(),
            errorCode: 'UserNotFound',
            errorMsg: 'User data not found'
        });
    }

    // Filter by requested FI types
    const fiData = userData.FI.filter(fi => session.fiTypes.includes(fi.fiType));

    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        txnid: uuidv4(),
        FI: fiData
    });
});

// ============================================
// API 5: HEARTBEAT
// GET /Heartbeat
// ============================================
app.get('/Heartbeat', (req, res) => {
    res.json({
        ver: '1.0',
        timestamp: new Date().toISOString(),
        Status: 'UP'
    });
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`\n🚀 Mock AA Server running on http://localhost:${PORT}\n`);
    console.log('Account Discovery & Linking:');
    console.log('  POST /Accounts/discover       - Find accounts by mobile');
    console.log('  POST /Accounts/link           - Initiate linking (sends OTP)');
    console.log('  POST /Accounts/link/verify    - Verify OTP & link account');
    console.log('  GET  /Accounts/linked/:mobile - Get linked accounts');
    console.log('\nConsent & Data Flow:');
    console.log('  POST /Consent                 - Create consent');
    console.log('  GET  /Consent/handle/:id      - Check consent status');
    console.log('  POST /FI/request              - Request FI data');
    console.log('  GET  /FI/fetch/:sessionId     - Fetch FI data');
    console.log('  GET  /Heartbeat               - Health check');
    console.log('\nTest Mobile Numbers:');
    console.log('  9876543210 → priya@aa');
    console.log('  9123456780 → ramesh@aa');
    console.log('  9445678901 → suresh@aa');
    console.log('\n📱 Mock OTP: 123456\n');
});
