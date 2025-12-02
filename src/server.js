const express = require('express');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==================== EMAIL CONFIGURATION ====================
// Using Gmail SMTP (configure with your Gmail credentials)
// For production, use environment variables
const emailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER || 'your-email@gmail.com',
        pass: process.env.GMAIL_PASSWORD || 'your-app-password'
    }
});

// Alternative: Using SendGrid (uncomment if using SendGrid)
/*
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);
*/

// ==================== TWILIO CONFIGURATION ====================
let twilioClient = null;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;
const ALERT_PHONE = process.env.ALERT_PHONE_NUMBER;

// Only initialize Twilio if credentials are provided
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_ACCOUNT_SID.startsWith('AC')) {
    twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
    );
    console.log('✓ Twilio initialized successfully');
} else {
    console.log('⚠️  Twilio credentials not configured - SMS/call alerts disabled');
    console.log('   To enable SMS/calls, add TWILIO_ACCOUNT_SID (must start with "AC") to .env');
}

// ==================== ROUTES ====================

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// Send alert email
app.post('/api/send-alert', async (req, res) => {
    try {
        const { recipient, subject, violations, timestamp, gasValue, lpgValue, tempValue } = req.body;

        // Validate recipient email
        if (!recipient || !isValidEmail(recipient)) {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid email address' 
            });
        }

        // Create email content
        const emailContent = generateEmailContent({
            violations,
            timestamp,
            gasValue,
            lpgValue,
            tempValue
        });

        // Send email
        await emailTransporter.sendMail({
            from: process.env.GMAIL_USER || 'smart-detector@example.com',
            to: recipient,
            subject: subject || '🚨 FIRE/GAS DETECTION ALERT',
            html: emailContent
        });

        console.log(`[${timestamp}] Alert email sent to: ${recipient}`);
        
        res.json({ 
            success: true, 
            message: 'Alert email sent successfully' 
        });

    } catch (error) {
        console.error('Email send error:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Test email endpoint
app.post('/api/test-email', async (req, res) => {
    try {
        const { recipient } = req.body;

        if (!recipient || !isValidEmail(recipient)) {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid email address' 
            });
        }

        await emailTransporter.sendMail({
            from: process.env.GMAIL_USER || 'smart-detector@example.com',
            to: recipient,
            subject: '✅ Smart Detection System - Test Email',
            html: `
                <h2>Test Email</h2>
                <p>This is a test email from the Smart Smoke & Gas Detection System.</p>
                <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
                <p>If you received this, your email alert system is working correctly!</p>
            `
        });

        res.json({ 
            success: true, 
            message: 'Test email sent successfully' 
        });

    } catch (error) {
        console.error('Test email error:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Get configuration
app.get('/api/config', (req, res) => {
    res.json({
        thresholds: {
            gas: 40,
            lpg: 30,
            temperature: 60
        },
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});

// ==================== TWILIO SMS ENDPOINT ====================
// Send SMS alert
app.post('/api/send-sms', async (req, res) => {
    try {
        if (!twilioClient) {
            return res.status(400).json({ 
                success: false, 
                error: 'Twilio not configured. Add TWILIO_ACCOUNT_SID to .env file.' 
            });
        }

        const { phoneNumber, violations, timestamp, gasValue, lpgValue, tempValue } = req.body;

        if (!phoneNumber) {
            return res.status(400).json({ 
                success: false, 
                error: 'Phone number is required' 
            });
        }

        const message = generateSMSContent({
            violations,
            gasValue,
            lpgValue,
            tempValue
        });

        const sms = await twilioClient.messages.create({
            body: message,
            from: TWILIO_PHONE,
            to: phoneNumber
        });

        console.log(`[${timestamp}] SMS sent to: ${phoneNumber} (SID: ${sms.sid})`);
        
        res.json({ 
            success: true, 
            message: 'SMS alert sent successfully',
            messageSid: sms.sid
        });

    } catch (error) {
        console.error('SMS send error:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// ==================== TWILIO VOICE CALL ENDPOINT ====================
// Make emergency call with alert
app.post('/api/make-call', async (req, res) => {
    try {
        if (!twilioClient) {
            return res.status(400).json({ 
                success: false, 
                error: 'Twilio not configured. Add TWILIO_ACCOUNT_SID to .env file.' 
            });
        }

        const { phoneNumber, violations, timestamp } = req.body;

        if (!phoneNumber) {
            return res.status(400).json({ 
                success: false, 
                error: 'Phone number is required' 
            });
        }

        const callMessage = generateCallMessage({ violations });

        const call = await twilioClient.calls.create({
            url: `http://localhost:${PORT}/api/twiml-response?message=${encodeURIComponent(callMessage)}`,
            to: phoneNumber,
            from: TWILIO_PHONE
        });

        console.log(`[${timestamp}] Call initiated to: ${phoneNumber} (SID: ${call.sid})`);
        
        res.json({ 
            success: true, 
            message: 'Emergency call initiated',
            callSid: call.sid
        });

    } catch (error) {
        console.error('Call error:', error.message);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// TwiML response for voice calls
app.get('/api/twiml-response', (req, res) => {
    const message = req.query.message || 'Alert from smart detection system';
    
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
        <Response>
            <Say voice="woman">${message}</Say>
            <Pause length="2"/>
            <Say voice="woman">This is an automated emergency alert from your Smart Fire and Gas Detection System. Please check the affected area immediately.</Say>
        </Response>`;
    
    res.type('text/xml');
    res.send(twiml);
});

// ==================== HELPER FUNCTIONS ====================

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function generateEmailContent(data) {
    const { violations, timestamp, gasValue, lpgValue, tempValue } = data;
    
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: #f44336; color: white; padding: 20px; border-radius: 5px; text-align: center; }
                .content { padding: 20px; background: #f5f5f5; border-radius: 5px; margin-top: 15px; }
                .violations { background: white; padding: 15px; border-left: 4px solid #f44336; margin: 15px 0; }
                .violation-item { margin: 8px 0; color: #c62828; }
                .readings { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; }
                .reading-item { margin: 8px 0; padding: 5px; border-left: 3px solid #2196f3; }
                .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; font-size: 0.9em; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🚨 FIRE/GAS DETECTION ALERT</h1>
                    <p>Critical threshold violation detected!</p>
                </div>
                
                <div class="content">
                    <p><strong>Alert Time:</strong> ${timestamp}</p>
                    
                    <div class="violations">
                        <h3>Threshold Violations:</h3>
                        ${violations.split(',').map(v => `<div class="violation-item">🔴 ${v.trim()}</div>`).join('')}
                    </div>
                    
                    <div class="readings">
                        <h3>Current Sensor Readings:</h3>
                        <div class="reading-item"><strong>Gas (MQ-2):</strong> ${gasValue} ppm</div>
                        <div class="reading-item"><strong>LPG (MQ-5):</strong> ${lpgValue} ppm</div>
                        <div class="reading-item"><strong>Temperature:</strong> ${tempValue}°C</div>
                    </div>
                    
                    <p style="color: #c62828; font-weight: bold;">
                        ⚠️ IMMEDIATE ACTION REQUIRED!
                    </p>
                    <ul style="color: #333;">
                        <li>Evacuate the affected area immediately</li>
                        <li>Contact emergency services if necessary</li>
                        <li>Check the Smart Detection System for detailed logs</li>
                        <li>Do not use electrical devices if gas is detected</li>
                    </ul>
                </div>
                
                <div class="footer">
                    <p>Smart Smoke & Gas Detection System v1.0</p>
                    <p>This is an automated alert. Do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
}

function generateSMSContent(data) {
    const { violations, gasValue, lpgValue, tempValue } = data;
    
    return `🚨 FIRE/GAS ALERT! Gas:${gasValue}ppm LPG:${lpgValue}ppm Temp:${tempValue}°C - EVACUATE AREA. Reply STOP to unsubscribe.`;
}

function generateCallMessage(data) {
    const { violations } = data;
    const violationList = violations.split(',').join('. ').trim();
    
    return `This is an emergency alert from your Fire and Gas Detection System. ${violationList}. Evacuate the area immediately.`;
}

// ==================== ERROR HANDLING ====================

app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
    console.error('Server error:', err.message);
    res.status(500).json({ 
        success: false,
        error: 'Internal server error',
        message: err.message 
    });
});

// ==================== SERVER STARTUP ====================

app.listen(PORT, () => {
    console.log(`
    ╔═════════════════════════════════════════════════╗
    ║  Smart Smoke & Gas Detection System             ║
    ║  Server running on http://localhost:${PORT}      ║
    ║                                                 ║
    ║  Open your browser and navigate to:             ║
    ║  http://localhost:${PORT}                        ║
    ╚═════════════════════════════════════════════════╝
    `);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\nShutting down gracefully...');
    // process.exit(0);
});

module.exports = app;
