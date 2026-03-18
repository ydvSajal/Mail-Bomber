/**
 * MailTest Pro — SMTP Relay Server
 * Run with: node server.js
 * Then open index.html in your browser.
 */

const http = require('http');
const nodemailer = require('nodemailer');

const PORT = 3001;

const server = http.createServer(async (req, res) => {
  // CORS headers so the browser page can call this
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'POST' || req.url !== '/send') {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  // Parse request body
  let body = '';
  req.on('data', chunk => body += chunk.toString());
  req.on('end', async () => {
    try {
      const { host, port, user, pass, to, subject, body: text } = JSON.parse(body);

      if (!host || !user || !pass || !to || !subject) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Missing required fields' }));
        return;
      }

      // Create transporter
      const transporter = nodemailer.createTransport({
        host,
        port: parseInt(port) || 587,
        secure: parseInt(port) === 465,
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
      res.writeHead(200);
      res.end(JSON.stringify({ success: true, messageId: info.messageId }));

    } catch (e) {
      console.error('❌ Error:', e.message);
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 MailTest Pro relay server running on http://localhost:${PORT}`);
  console.log(`📬 Open index.html in your browser and start sending!\n`);
});
