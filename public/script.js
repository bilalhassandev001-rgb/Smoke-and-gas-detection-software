// ==================== SYSTEM CONFIGURATION ====================
const config = {
    thresholds: {
        gas: 40,        // ppm
        lpg: 30,        // ppm
        temperature: 60 // °C
    },
    sensors: {
        gas: { id: 'gasSensor', unit: ' ppm', display: 'gasValue' },
        lpg: { id: 'lpgSensor', unit: ' ppm', display: 'lpgValue' },
        temperature: { id: 'tempSensor', unit: '°C', display: 'tempValue' }
    }
};

// ==================== STATE MANAGEMENT ====================
const state = {
    isAlarmActive: false,
    alertsSent: [],
    eventLog: [],
    currentViolations: [],
    maxLogEntries: 50
};

// ==================== DOM ELEMENTS ====================
const dom = {
    // Sensors
    gasSensor: document.getElementById('gasSensor'),
    lpgSensor: document.getElementById('lpgSensor'),
    tempSensor: document.getElementById('tempSensor'),
    
    // Display values
    gasValue: document.getElementById('gasValue'),
    lpgValue: document.getElementById('lpgValue'),
    tempValue: document.getElementById('tempValue'),
    
    // Controls
    enableBuzzer: document.getElementById('enableBuzzer'),
    enableLED: document.getElementById('enableLED'),
    enableEmail: document.getElementById('enableEmail'),
    enableSMS: document.getElementById('enableSMS'),
    enableCall: document.getElementById('enableCall'),
    enableLog: document.getElementById('enableLog'),
    alertEmail: document.getElementById('alertEmail'),
    alertPhone: document.getElementById('alertPhone'),
    
    // Buttons
    testAlarmBtn: document.getElementById('testAlarmBtn'),
    resetBtn: document.getElementById('resetBtn'),
    
    // Status displays
    systemStatus: document.getElementById('systemStatus'),
    alertBox: document.getElementById('alertBox'),
    alertMessage: document.getElementById('alertMessage'),
    violations: document.getElementById('violations'),
    activeAlarmsList: document.getElementById('activeAlarmsList'),
    emailStatus: document.getElementById('emailStatus'),
    eventLog: document.getElementById('eventLog'),
    
    // SVG Components
    diagram: document.getElementById('systemDiagram'),
    buzzerSound: document.getElementById('buzzerSound')
};

// ==================== EVENT LISTENERS ====================
document.addEventListener('DOMContentLoaded', () => {
    initializeSystem();
    setupEventListeners();
    logEvent('System initialized successfully');
});

function setupEventListeners() {
    // Sensor value changes
    dom.gasSensor.addEventListener('input', handleSensorChange);
    dom.lpgSensor.addEventListener('input', handleSensorChange);
    dom.tempSensor.addEventListener('input', handleSensorChange);
    
    // Button controls
    dom.testAlarmBtn.addEventListener('click', triggerTestAlarm);
    dom.resetBtn.addEventListener('click', resetSystem);
}

// ==================== SENSOR MONITORING ====================
function handleSensorChange() {
    const gasValue = parseFloat(dom.gasSensor.value);
    const lpgValue = parseFloat(dom.lpgSensor.value);
    const tempValue = parseFloat(dom.tempSensor.value);
    
    // Update display values
    dom.gasValue.textContent = gasValue + config.sensors.gas.unit;
    dom.lpgValue.textContent = lpgValue + config.sensors.lpg.unit;
    dom.tempValue.textContent = tempValue + config.sensors.temperature.unit;
    
    // Update SVG display
    updateSensorDisplay(gasValue, lpgValue, tempValue);
    
    // Check thresholds
    checkThresholds(gasValue, lpgValue, tempValue);
}

function updateSensorDisplay(gas, lpg, temp) {
    const svgDoc = dom.diagram;
    const gasSensorElement = svgDoc.querySelector('#comp-gas1 .sensor-reading');
    const lpgSensorElement = svgDoc.querySelector('#comp-gas2 .sensor-reading');
    const tempSensorElement = svgDoc.querySelector('#comp-temp .sensor-reading');
    
    if (gasSensorElement) gasSensorElement.textContent = gas + ' ppm';
    if (lpgSensorElement) lpgSensorElement.textContent = lpg + ' ppm';
    if (tempSensorElement) tempSensorElement.textContent = temp + '°C';
}

function checkThresholds(gas, lpg, temp) {
    state.currentViolations = [];
    let maxSeverity = 'normal'; // normal, warning, alarm
    
    // Check gas threshold
    if (gas > config.thresholds.gas) {
        state.currentViolations.push(`Gas: ${gas} ppm (threshold: ${config.thresholds.gas} ppm)`);
        maxSeverity = gas > config.thresholds.gas * 1.5 ? 'alarm' : 'warning';
    }
    
    // Check LPG threshold
    if (lpg > config.thresholds.lpg) {
        state.currentViolations.push(`LPG: ${lpg} ppm (threshold: ${config.thresholds.lpg} ppm)`);
        if (lpg > config.thresholds.lpg * 1.5) maxSeverity = 'alarm';
        else if (maxSeverity !== 'alarm') maxSeverity = 'warning';
    }
    
    // Check temperature threshold
    if (temp > config.thresholds.temperature) {
        state.currentViolations.push(`Temperature: ${temp}°C (threshold: ${config.thresholds.temperature}°C)`);
        if (temp > config.thresholds.temperature * 1.5) maxSeverity = 'alarm';
        else if (maxSeverity !== 'alarm') maxSeverity = 'warning';
    }
    
    // Update system status
    updateSystemStatus(maxSeverity);
    
    // Handle alarm if needed
    if (maxSeverity === 'alarm' && !state.isAlarmActive) {
        triggerAlarm();
    } else if (maxSeverity !== 'alarm' && state.isAlarmActive) {
        deactivateAlarm();
    }
}

// ==================== ALARM SYSTEM ====================
function triggerAlarm() {
    if (state.isAlarmActive) return;
    
    state.isAlarmActive = true;
    
    // Log event
    logEvent('⚠️ ALARM TRIGGERED - Threshold violation detected!');
    
    // Trigger visual and audio alerts
    if (dom.enableBuzzer.checked) {
        playBuzzer();
    }
    
    if (dom.enableLED.checked) {
        activateLEDs();
    }
    
    // Send email alert
    if (dom.enableEmail.checked) {
        sendEmailAlert();
    }
    
    // Send SMS alert
    if (dom.enableSMS.checked) {
        sendSMSAlert();
    }
    
    // Make emergency call
    if (dom.enableCall.checked) {
        makeEmergencyCall();
    }
    
    // Update active alarms display
    updateActiveAlarms();
}

function triggerTestAlarm() {
    if (!state.isAlarmActive) {
        logEvent('🔔 TEST ALARM - Testing alert system');
        
        if (dom.enableBuzzer.checked) {
            playBuzzer();
        }
        
        if (dom.enableLED.checked) {
            activateLEDs();
        }
        
        if (dom.enableEmail.checked) {
            logEvent('📧 Test email sent to: ' + dom.alertEmail.value);
        }
    }
}

function deactivateAlarm() {
    if (!state.isAlarmActive) return;
    
    state.isAlarmActive = false;
    stopBuzzer();
    deactivateLEDs();
    logEvent('✅ Alarm deactivated - System returned to normal');
    updateActiveAlarms();
}

function playBuzzer() {
    // Create oscillator for buzzer sound
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800; // 800 Hz
    oscillator.type = 'square';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

function stopBuzzer() {
    // Buzzer stops automatically
}

function activateLEDs() {
    const redLED = dom.diagram.querySelector('#comp-led-red');
    const greenLED = dom.diagram.querySelector('#comp-led-green');
    
    if (redLED) {
        redLED.classList.remove('alarm');
        redLED.classList.add('alarm');
    }
    
    if (greenLED) {
        greenLED.classList.remove('active');
    }
}

function deactivateLEDs() {
    const redLED = dom.diagram.querySelector('#comp-led-red');
    const greenLED = dom.diagram.querySelector('#comp-led-green');
    
    if (redLED) {
        redLED.classList.remove('alarm');
    }
    
    if (greenLED) {
        greenLED.classList.add('active');
    }
}

// ==================== EMAIL ALERT SYSTEM ====================
function sendEmailAlert() {
    const timestamp = new Date().toLocaleString();
    const violations = state.currentViolations.join(', ');
    const recipient = dom.alertEmail.value;
    
    // Simulate email sending via fetch to backend
    fetch('/api/send-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            recipient: recipient,
            subject: '🚨 FIRE/GAS DETECTION ALERT',
            violations: violations,
            timestamp: timestamp,
            gasValue: dom.gasSensor.value,
            lpgValue: dom.lpgSensor.value,
            tempValue: dom.tempSensor.value
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            addEmailNotification(`✅ Alert email sent to: ${recipient}`, 'success');
            logEvent(`📧 Email alert sent to: ${recipient}`);
        } else {
            addEmailNotification(`❌ Failed to send email: ${data.error}`, 'error');
            logEvent(`❌ Email send failed: ${data.error}`);
        }
    })
    .catch(error => {
        addEmailNotification(`❌ Error: ${error.message}`, 'error');
        logEvent(`❌ Email error: ${error.message}`);
    });
}

// ==================== SMS ALERT SYSTEM ====================
function sendSMSAlert() {
    const timestamp = new Date().toLocaleString();
    const violations = state.currentViolations.join(', ');
    const phoneNumber = dom.alertPhone.value;
    
    if (!phoneNumber) {
        logEvent('❌ SMS Error: No phone number configured');
        return;
    }
    
    fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            phoneNumber: phoneNumber,
            violations: violations,
            timestamp: timestamp,
            gasValue: dom.gasSensor.value,
            lpgValue: dom.lpgSensor.value,
            tempValue: dom.tempSensor.value
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            addEmailNotification(`✅ SMS sent to: ${phoneNumber}`, 'success');
            logEvent(`📱 SMS alert sent to: ${phoneNumber}`);
        } else {
            addEmailNotification(`❌ Failed to send SMS: ${data.error}`, 'error');
            logEvent(`❌ SMS send failed: ${data.error}`);
        }
    })
    .catch(error => {
        addEmailNotification(`❌ SMS Error: ${error.message}`, 'error');
        logEvent(`❌ SMS error: ${error.message}`);
    });
}

// ==================== EMERGENCY CALL SYSTEM ====================
function makeEmergencyCall() {
    const timestamp = new Date().toLocaleString();
    const violations = state.currentViolations.join(', ');
    const phoneNumber = dom.alertPhone.value;
    
    if (!phoneNumber) {
        logEvent('❌ Call Error: No phone number configured');
        return;
    }
    
    fetch('/api/make-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            phoneNumber: phoneNumber,
            violations: violations,
            timestamp: timestamp
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            addEmailNotification(`✅ Emergency call initiated to: ${phoneNumber}`, 'success');
            logEvent(`☎️ Emergency call made to: ${phoneNumber}`);
        } else {
            addEmailNotification(`❌ Failed to make call: ${data.error}`, 'error');
            logEvent(`❌ Call failed: ${data.error}`);
        }
    })
    .catch(error => {
        addEmailNotification(`❌ Call Error: ${error.message}`, 'error');
        logEvent(`❌ Call error: ${error.message}`);
    });
}

// ==================== STATUS UPDATES ====================
function updateSystemStatus(severity) {
    const statusEl = dom.systemStatus;
    
    statusEl.className = 'status-indicator ' + severity;
    
    switch(severity) {
        case 'normal':
            statusEl.textContent = '● NORMAL';
            break;
        case 'warning':
            statusEl.textContent = '● WARNING';
            break;
        case 'alarm':
            statusEl.textContent = '● ALARM 🚨';
            break;
    }
    
    // Update alert box
    updateAlertBox(severity);
    
    // Update diagram components
    updateComponentVisualization(severity);
}

function updateAlertBox(severity) {
    dom.alertBox.className = 'alert-box ' + severity;
    
    if (severity === 'normal') {
        dom.alertMessage.textContent = 'System operating normally. All sensors within safe limits.';
        dom.violations.textContent = 'No threshold violations detected';
    } else if (severity === 'warning') {
        dom.alertMessage.textContent = '⚠️ WARNING: One or more sensors approaching threshold limits!';
        dom.violations.innerHTML = state.currentViolations
            .map(v => `<div>⚠️ ${v}</div>`)
            .join('');
    } else if (severity === 'alarm') {
        dom.alertMessage.textContent = '🚨 CRITICAL ALERT: Threshold limits exceeded!';
        dom.violations.innerHTML = state.currentViolations
            .map(v => `<div>🔴 ${v}</div>`)
            .join('');
    }
}

function updateComponentVisualization(severity) {
    const components = dom.diagram.querySelectorAll('.component');
    
    components.forEach(comp => {
        comp.classList.remove('warning', 'alarm');
        if (severity === 'warning') {
            comp.classList.add('warning');
        } else if (severity === 'alarm') {
            comp.classList.add('alarm');
        }
    });
    
    // Update Arduino status
    const arduino = dom.diagram.querySelector('#comp-arduino .status-text');
    if (arduino) {
        if (severity === 'normal') {
            arduino.textContent = 'Monitoring...';
        } else if (severity === 'warning') {
            arduino.textContent = 'Warning detected!';
        } else {
            arduino.textContent = 'ALARM ACTIVE!';
        }
    }
}

function updateActiveAlarms() {
    if (state.isAlarmActive) {
        const timestamp = new Date().toLocaleTimeString();
        const alarmHTML = `
            <div class="alarm-item">
                <strong>🔴 ACTIVE ALARM</strong><br>
                <small>${timestamp}</small><br>
                ${state.currentViolations.map(v => `• ${v}`).join('<br>')}
            </div>
        `;
        dom.activeAlarmsList.innerHTML = alarmHTML;
    } else {
        dom.activeAlarmsList.innerHTML = '<p class="empty-state">No active alarms</p>';
    }
}

// ==================== LOGGING SYSTEM ====================
function logEvent(message) {
    if (!dom.enableLog.checked) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = {
        time: timestamp,
        message: message
    };
    
    state.eventLog.unshift(logEntry);
    
    // Keep only last 50 entries
    if (state.eventLog.length > state.maxLogEntries) {
        state.eventLog.pop();
    }
    
    // Update display
    updateEventLogDisplay();
}

function updateEventLogDisplay() {
    const logHTML = state.eventLog
        .map(entry => `
            <div class="log-entry">
                <span class="log-time">${entry.time}</span><br>
                <span class="log-message">${entry.message}</span>
            </div>
        `)
        .join('');
    
    dom.eventLog.innerHTML = logHTML || '<p class="empty-state">No events logged yet</p>';
}

function addEmailNotification(message, type = 'info') {
    const emailItem = document.createElement('div');
    emailItem.className = 'email-item' + (type === 'error' ? ' error' : '');
    
    const timestamp = new Date().toLocaleTimeString();
    emailItem.innerHTML = `
        <span class="email-time">${timestamp}</span><br>
        ${message}
    `;
    
    dom.emailStatus.insertBefore(emailItem, dom.emailStatus.firstChild);
    
    // Remove if more than 10 entries
    while (dom.emailStatus.children.length > 10) {
        dom.emailStatus.removeChild(dom.emailStatus.lastChild);
    }
}

// ==================== SYSTEM CONTROL ====================
function initializeSystem() {
    logEvent('🟢 Initializing Smart Detection System...');
    logEvent('📡 Sensors ready: MQ-2, MQ-5, Temperature');
    logEvent('⚙️ Arduino: Connected');
    logEvent('🔋 Power Supply: Active');
    logEvent('📧 Email alerts configured');
    logEvent('✅ System ready for monitoring');
    
    // Initialize LEDs to green
    deactivateLEDs();
}

function resetSystem() {
    // Reset sensor values
    dom.gasSensor.value = 10;
    dom.lpgSensor.value = 5;
    dom.tempSensor.value = 25;
    
    // Reset state
    state.isAlarmActive = false;
    state.currentViolations = [];
    state.alertsSent = [];
    
    // Reset displays
    handleSensorChange();
    deactivateLEDs();
    dom.activeAlarmsList.innerHTML = '<p class="empty-state">No active alarms</p>';
    
    logEvent('🔄 System reset to normal operating conditions');
}

// ==================== INITIALIZATION ====================
// Start monitoring
setInterval(handleSensorChange, 500);
