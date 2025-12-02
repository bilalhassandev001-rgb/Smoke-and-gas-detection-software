# Smart Smoke & Gas Detection System (Simulation)

This project simulates a smart smoke and gas detection system with interactive UI, component diagram, and multi-channel alert integration (Email, SMS, Voice Calls).

## Features
- Simulated sensors: MQ-2, MQ-5, Temperature/Flame
- Interactive dashboard with sliders and status indicators
- Animated component diagram showing the Arduino and peripherals
- Visual and audio alerts (buzzer, LEDs)
- **Email alerts** via SMTP (Nodemailer)
- **SMS alerts** via Twilio
- **Emergency voice calls** via Twilio
- Event logging and notification history

## Getting Started

### 1. Install Dependencies

```powershell
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```dotenv
# Gmail Configuration (Optional - for email alerts)
GMAIL_USER=your-email@gmail.com
GMAIL_PASSWORD=your_app_password_here

# Twilio Configuration (For SMS & Voice Calls)
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
ALERT_PHONE_NUMBER=+234XXXXXXXXXX

PORT=3000
```

### 3. Get Twilio Credentials

1. Sign up at https://www.twilio.com
2. Get your **Account SID** and **Auth Token** from the dashboard
3. Get a **Twilio phone number** (or use a verified number)
4. Add your phone number as a verified recipient initially

### 4. Start the Server

```powershell
npm start
# Or with Node directly:
node src/server.js
```

5. Open your browser to **http://localhost:3000**

## How to Use

1. **Set Sensor Values**: Use the sliders to simulate sensor readings
2. **Configure Alerts**: Check which alerts you want (SMS, Email, Call, etc.)
3. **Enter Contact Info**: 
   - Email address for email alerts
   - Phone number (in international format) for SMS/calls
4. **Trigger Alarm**: Increase sensor values above thresholds to trigger alerts:
   - Gas > 40 ppm
   - LPG > 30 ppm
   - Temperature > 60°C
5. **View Status**: Check the component diagram and event log in real-time

## Alert Types

- **Buzzer & LEDs**: Instant visual/audio feedback
- **SMS**: Quick text message with sensor readings
- **Voice Call**: Automated call with spoken alert (Twilio only)
- **Email**: Detailed HTML email with full sensor data
- **Event Log**: All events tracked locally

## Project Structure
- `public/` - Frontend UI (HTML, CSS, JavaScript)
- `src/` - Backend server (Node.js + Express)
- `package.json` - Dependencies and scripts
- `.env` - Environment configuration

## Troubleshooting

**Email not working?**
- Check Gmail App Password is correct (without spaces)
- Ensure 2FA is enabled on your Gmail account
- Go to https://myaccount.google.com/apppasswords

**SMS/Calls not working?**
- Verify Twilio credentials are correct
- Ensure phone number is in international format (+country-code)
- Check Twilio account has sufficient balance/credits
- Verify phone number is added as a verified recipient

## License
MIT
