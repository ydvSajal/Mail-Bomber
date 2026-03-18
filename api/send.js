/**
 * Vercel Serverless Function — SMTP Relay
 * Reads SMTP config from environment variables.
 * Endpoint: POST /api/send
 */

const nodemailer = require('nodemailer');

module.exports = async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Read SMTP config from environment variables
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return res.status(500).json({ error: 'SMTP environment variables not configured on the server.' });
  }

  try {
    const { to, subject, body: text } = req.body;

    if (!to || !subject) {
      return res.status(400).json({ error: 'Missing required fields (to, subject)' });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      tls: { rejectUnauthorized: false }
    });

    // Build proper HTML email body
    const htmlBody = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:20px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#333;background:#fff;">
<div style="max-width:600px;margin:0 auto;">
${text.split('\n').map(line => `<p style="margin:4px 0;">${line || '&nbsp;'}</p>`).join('\n')}
</div>
</body>
</html>`;

    // Send mail with proper headers to avoid spam
    const info = await transporter.sendMail({
      from: `"TOM" <${user}>`,
      to,
      replyTo: user,
      subject,
      text,
      html: htmlBody,
      headers: {
        'X-Priority': '3',
        'X-Mailer': 'Nodemailer',
        'MIME-Version': '1.0'
      }
    });

    console.log(`✅ Sent: ${subject.substring(0, 50)}... → ${info.messageId}`);
    return res.status(200).json({ success: true, messageId: info.messageId });

  } catch (e) {
    console.error('❌ Error:', e.message);
    return res.status(500).json({ error: e.message });
  }
};
