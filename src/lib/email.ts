import nodemailer from 'nodemailer';
import { Contact, Incident } from './supabase';

// Create reusable SMTP transporter
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

// Severity color mapping for email
const severityColors: Record<string, string> = {
  low: '#f59e0b',
  medium: '#f97316',
  high: '#ef4444',
  critical: '#7c2d12',
};

const severityEmoji: Record<string, string> = {
  low: '🟡',
  medium: '🟠',
  high: '🔴',
  critical: '⚫',
};

/**
 * Send incident alert email with captured frame to a contact
 */
export async function sendIncidentAlert(
  contact: Contact,
  incident: Incident,
  frameBuffer: Buffer,
  cameraName: string
): Promise<boolean> {
  try {
    const transporter = createTransporter();
    const emoji = severityEmoji[incident.severity] || '⚠️';
    const color = severityColors[incident.severity] || '#ef4444';
    const timestamp = new Date(incident.detected_at).toLocaleString();

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0a0a0f; color: #e2e8f0; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; background: #111827; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b; }
        .header { background: linear-gradient(135deg, ${color}22, ${color}44); padding: 24px; border-bottom: 2px solid ${color}; }
        .header h1 { margin: 0; font-size: 22px; color: ${color}; }
        .header p { margin: 4px 0 0; color: #94a3b8; font-size: 13px; }
        .frame-container { padding: 16px; text-align: center; }
        .frame-container img { max-width: 100%; border-radius: 8px; border: 2px solid ${color}44; }
        .details { padding: 20px; }
        .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #1e293b; }
        .detail-label { color: #64748b; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; }
        .detail-value { color: #e2e8f0; font-size: 14px; font-weight: 500; }
        .severity-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; text-transform: uppercase; background: ${color}22; color: ${color}; border: 1px solid ${color}44; }
        .description { padding: 16px 20px; background: #0a0a0f; margin: 0 16px 16px; border-radius: 8px; color: #cbd5e1; font-size: 14px; line-height: 1.6; }
        .footer { padding: 16px 20px; text-align: center; color: #475569; font-size: 12px; border-top: 1px solid #1e293b; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${emoji} SENTINEL ALERT — ${incident.threat_type.toUpperCase().replace('_', ' ')}</h1>
          <p>Automated threat detection notification</p>
        </div>
        <div class="frame-container">
          <img src="cid:incident-frame" alt="Captured Incident Frame" />
        </div>
        <div class="details">
          <div class="detail-row">
            <span class="detail-label">Severity</span>
            <span class="severity-badge">${incident.severity.toUpperCase()}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Camera</span>
            <span class="detail-value">${cameraName}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Detected At</span>
            <span class="detail-value">${timestamp}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Confidence</span>
            <span class="detail-value">${(incident.confidence * 100).toFixed(1)}%</span>
          </div>
        </div>
        <div class="description">
          <strong>AI Analysis:</strong><br/>${incident.description}
        </div>
        <div class="footer">
          Sentinel AI Surveillance System — Automated Alert<br/>
          Do not reply to this email.
        </div>
      </div>
    </body>
    </html>`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: contact.email,
      subject: `${emoji} [SENTINEL] ${incident.severity.toUpperCase()} — ${incident.threat_type.replace('_', ' ')} detected at ${cameraName}`,
      html: htmlContent,
      attachments: [
        {
          filename: `incident-${incident.id}.jpg`,
          content: frameBuffer,
          cid: 'incident-frame',
        },
      ],
    });

    console.log(`✉️  Alert sent to ${contact.name} (${contact.email})`);
    return true;
  } catch (error) {
    console.error(`Failed to send alert to ${contact.email}:`, error);
    return false;
  }
}
