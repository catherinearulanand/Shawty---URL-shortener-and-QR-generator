import express from 'express';
import cors from 'cors';
import QRCode from 'qrcode';
import useragent from 'useragent';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets without auto-serving index.html
app.use(express.static(__dirname, {
  index: false
}));

// ----------------------------------------------------
// 1. Storage & High-Performance In-Memory Cache (Redis equivalent)
// ----------------------------------------------------
const cache = new Map();
const linksDb = new Map();
const aliasSet = new Set();
const clickEvents = [];

let autoIncrementId = 1000000;
const BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encodeBase62(num) {
  let str = '';
  while (num > 0) {
    str = BASE62[num % 62] + str;
    num = Math.floor(num / 62);
  }
  return str || '0';
}

// ----------------------------------------------------
// ECR-01: Malware & Threat Detection Engine
// ----------------------------------------------------
const BLACKLISTED_DOMAINS = new Set([
  'malware.com', 'phishing.xyz', 'badsite.net', 'virus.exe',
  'trojan-download.org', 'ransomware-pay.io', 'evil.com',
  'login-verify-bank.com', 'credential-stealer.cc', 'exploit-kit.info'
]);

const SUSPICIOUS_KEYWORDS = [
  /malware/i, /phishing/i, /trojan/i, /ransomware/i, /exploit/i,
  /credential-steal/i, /bank-login-verify/i, /virus-download/i, /account-hack/i
];

function checkMalwareThreat(urlStr) {
  try {
    const formatted = urlStr.startsWith('http') ? urlStr : `https://${urlStr}`;
    const parsed = new URL(formatted);
    const hostname = parsed.hostname.toLowerCase();

    // 1. Blacklist Check
    if (BLACKLISTED_DOMAINS.has(hostname)) {
      return { isMalicious: true, reason: `Domain '${hostname}' is listed on the Threat Intelligence Blacklist` };
    }

    // 2. Keyword Pattern Check
    for (const kw of SUSPICIOUS_KEYWORDS) {
      if (kw.test(urlStr)) {
        return { isMalicious: true, reason: `URL contains suspicious threat pattern '${kw.source}'` };
      }
    }

    // 3. Mock Threat Intel API Simulation
    if (hostname.includes('dangerous') || hostname.includes('untrusted')) {
      return { isMalicious: true, reason: `Mock Security Threat API flagged domain '${hostname}' as unsafe` };
    }

    return { isMalicious: false };
  } catch (err) {
    return { isMalicious: false };
  }
}

// Pre-seed demo links on startup
const seedCode = 'shawty-demo';
const seedLink = {
  id: 999999,
  short_code: seedCode,
  long_url: 'https://github.com/google/antigravity',
  long_url_b: 'https://github.com/google',
  is_ab_test: true,
  split_ratio_a: 50,
  clicks_a: 710,
  clicks_b: 710,
  password: null,
  user_id: 1,
  is_custom_alias: true,
  created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
  expires_at: null,
  clicks: 1420
};
linksDb.set(seedCode, seedLink);
cache.set(seedCode, seedLink);
aliasSet.add(seedCode);

// Seed A/B & Password Protected Demos
const abCode = 'ab-demo';
const abLink = {
  id: 999998,
  short_code: abCode,
  long_url: 'https://news.ycombinator.com',
  long_url_b: 'https://github.com',
  is_ab_test: true,
  split_ratio_a: 70,
  clicks_a: 140,
  clicks_b: 60,
  password: null,
  user_id: 1,
  is_custom_alias: true,
  created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  expires_at: null,
  clicks: 200
};
linksDb.set(abCode, abLink);
cache.set(abCode, abLink);
aliasSet.add(abCode);

const passCode = 'secret-link';
const passLink = {
  id: 999997,
  short_code: passCode,
  long_url: 'https://en.wikipedia.org/wiki/Cryptography',
  long_url_b: null,
  is_ab_test: false,
  split_ratio_a: 100,
  clicks_a: 45,
  clicks_b: 0,
  password: 'shawtypassword123',
  user_id: 1,
  is_custom_alias: true,
  created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  expires_at: null,
  clicks: 45
};
linksDb.set(passCode, passLink);
cache.set(passCode, passLink);
aliasSet.add(passCode);

console.log(`[Seed] Demo links initialized: /${seedCode}, /${abCode}, /${passCode}`);

// Seed analytics history for demo link
const mockCountries = ['United States', 'Germany', 'India', 'United Kingdom', 'Japan', 'Canada', 'France'];
const mockBrowsers = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const mockDevices = ['Desktop', 'Mobile', 'Tablet'];

for (let i = 0; i < 120; i++) {
  const pastDays = Math.floor(Math.random() * 7);
  const clickDate = new Date(Date.now() - pastDays * 86400000 - Math.random() * 3600000 * 12);
  const variant = Math.random() > 0.5 ? 'A' : 'B';
  clickEvents.push({
    short_code: seedCode,
    clicked_at: clickDate.toISOString(),
    ip: `192.168.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`,
    country: mockCountries[Math.floor(Math.random() * mockCountries.length)],
    device: mockDevices[Math.random() > 0.4 ? 0 : (Math.random() > 0.5 ? 1 : 2)],
    browser: mockBrowsers[Math.floor(Math.random() * mockBrowsers.length)],
    referrer: Math.random() > 0.5 ? 'https://google.com' : 'https://twitter.com',
    variant
  });
}

// ----------------------------------------------------
// 2. Async Non-Blocking Background Analytics Worker
// ----------------------------------------------------
const asyncAnalyticsQueue = [];
let isWorkerProcessing = false;

function processBackgroundAnalytics() {
  if (isWorkerProcessing || asyncAnalyticsQueue.length === 0) return;
  isWorkerProcessing = true;
  setImmediate(() => {
    while (asyncAnalyticsQueue.length > 0) {
      const event = asyncAnalyticsQueue.shift();
      try {
        const agent = useragent.parse(event.user_agent);
        const fam = agent.device.family.toLowerCase();
        const deviceType = fam.includes('iphone') || fam.includes('android') || fam.includes('mobile') ? 'Mobile'
          : (fam.includes('ipad') || fam.includes('tablet') ? 'Tablet' : 'Desktop');
        const ipParts = event.ip.split('.');
        const lastPart = ipParts[ipParts.length - 1] || '0';
        const parsedIp = parseInt(lastPart.replace(/[^0-9]/g, ''), 10);
        const ipKey = isNaN(parsedIp) ? Math.floor(Math.random() * 100) : parsedIp;
        const country = mockCountries[Math.abs(ipKey) % mockCountries.length];
        clickEvents.push({
          short_code: event.short_code,
          clicked_at: event.timestamp,
          ip: event.ip,
          country,
          device: deviceType,
          browser: agent.family || 'Chrome',
          referrer: event.referrer || 'Direct',
          variant: event.variant || 'A'
        });
        const link = linksDb.get(event.short_code);
        if (link) {
          link.clicks = (link.clicks || 0) + 1;
          if (event.variant === 'B') {
            link.clicks_b = (link.clicks_b || 0) + 1;
          } else {
            link.clicks_a = (link.clicks_a || 0) + 1;
          }
        }
      } catch (err) {
        console.error('[AsyncWorker Error]', err.message);
      }
    }
    isWorkerProcessing = false;
  });
}

// ----------------------------------------------------
// 3. Serve Frontend at '/'
// ----------------------------------------------------
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ----------------------------------------------------
// 4. API Routes
// ----------------------------------------------------

// POST /api/check-threat (ECR-01 Real-Time Threat Checking API)
app.post('/api/check-threat', (req, res) => {
  const { url } = req.body;
  if (!url) return res.json({ isMalicious: false });
  const result = checkMalwareThreat(url);
  return res.json(result);
});

// POST /api/shorten
app.post('/api/shorten', (req, res) => {
  const { long_url, custom_alias, expires_at, is_ab_test, long_url_b, split_ratio_a, password, is_single_use } = req.body;

  if (!long_url || typeof long_url !== 'string') {
    return res.status(400).json({ error: 'Valid long_url is required' });
  }

  // ECR-01: Malware & Threat Check on Primary URL
  const threatCheckA = checkMalwareThreat(long_url);
  if (threatCheckA.isMalicious) {
    return res.status(400).json({
      error: `Security Alert: Destination URL is blocked by Threat Detection. ${threatCheckA.reason}`,
      is_malicious: true
    });
  }

  // ECR-01: Malware Check on Variant B URL if A/B Testing is enabled
  if (is_ab_test && long_url_b) {
    const threatCheckB = checkMalwareThreat(long_url_b);
    if (threatCheckB.isMalicious) {
      return res.status(400).json({
        error: `Security Alert: A/B Variant B URL is blocked by Threat Detection. ${threatCheckB.reason}`,
        is_malicious: true
      });
    }
  }

  let finalCode = '';
  let isCustom = false;

  if (custom_alias && custom_alias.trim()) {
    const cleanAlias = custom_alias.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (aliasSet.has(cleanAlias)) {
      return res.status(409).json({ error: `Custom alias '${cleanAlias}' is already taken. Guaranteed uniqueness enforced.` });
    }
    finalCode = cleanAlias;
    isCustom = true;
  } else {
    autoIncrementId++;
    finalCode = encodeBase62(autoIncrementId);
  }

  const formattedUrlA = long_url.startsWith('http') ? long_url : `https://${long_url}`;
  const formattedUrlB = (is_ab_test && long_url_b)
    ? (long_url_b.startsWith('http') ? long_url_b : `https://${long_url_b}`)
    : null;

  const newLink = {
    id: autoIncrementId,
    short_code: finalCode,
    long_url: formattedUrlA,
    long_url_b: formattedUrlB,
    is_ab_test: Boolean(is_ab_test && formattedUrlB),
    split_ratio_a: parseInt(split_ratio_a, 10) || 50,
    clicks_a: 0,
    clicks_b: 0,
    password: (password && password.trim()) ? password.trim() : null,
    is_single_use: Boolean(is_single_use),
    used: false,
    user_id: 1,
    is_custom_alias: isCustom,
    created_at: new Date().toISOString(),
    expires_at: expires_at || null,
    clicks: 0
  };

  linksDb.set(finalCode, newLink);
  cache.set(finalCode, newLink);
  aliasSet.add(finalCode);

  const short_url = `${req.protocol}://${req.get('host')}/${finalCode}`;
  return res.status(201).json({
    success: true,
    short_code: finalCode,
    short_url,
    long_url: newLink.long_url,
    long_url_b: newLink.long_url_b,
    is_ab_test: newLink.is_ab_test,
    split_ratio_a: newLink.split_ratio_a,
    has_password: Boolean(newLink.password),
    is_single_use: newLink.is_single_use,
    used: newLink.used,
    created_at: newLink.created_at,
    expires_at: newLink.expires_at
  });
});

// GET /api/links
app.get('/api/links', (req, res) => {
  const host = req.get('host');
  const links = Array.from(linksDb.values()).map(link => ({
    ...link,
    short_url: `${req.protocol}://${host}/${link.short_code}`,
    has_password: Boolean(link.password)
  }));
  res.json({ links });
});

// GET /api/benchmark
app.get('/api/benchmark', (req, res) => {
  const samples = 1000;
  const timings = [];
  for (let i = 0; i < samples; i++) {
    const start = process.hrtime.bigint();
    cache.get(seedCode);
    const end = process.hrtime.bigint();
    timings.push(Number(end - start) / 1e6);
  }
  const avg = timings.reduce((a, b) => a + b, 0) / timings.length;
  res.json({
    total_iterations: samples,
    average_redirect_lookup_ms: parseFloat(avg.toFixed(4)),
    min_latency_ms: parseFloat(Math.min(...timings).toFixed(4)),
    max_latency_ms: parseFloat(Math.max(...timings).toFixed(4)),
    status: avg < 5 ? 'OPTIMAL (< 5ms budget)' : 'DEGRADED'
  });
});

// GET /api/:code/qr
app.get('/api/:code/qr', async (req, res) => {
  const { code } = req.params;
  const link = linksDb.get(code);
  if (!link) return res.status(404).json({ error: 'Link code not found' });
  const shortUrl = `${req.protocol}://${req.get('host')}/${code}`;
  try {
    let darkColor = req.query.color || '#38BDF8';
    if (!darkColor.startsWith('#')) darkColor = '#' + darkColor;
    let lightColor = req.query.bg || '#080C14';
    if (!lightColor.startsWith('#')) lightColor = '#' + lightColor;
    const qrBuffer = await QRCode.toBuffer(shortUrl, {
      type: 'png', width: 400, margin: 2,
      color: { dark: darkColor, light: lightColor }
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(qrBuffer);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// GET /api/:code/analytics
app.get('/api/:code/analytics', (req, res) => {
  const { code } = req.params;
  const link = linksDb.get(code);
  if (!link) return res.status(404).json({ error: 'Link code not found' });

  const events = clickEvents.filter(e => e.short_code === code);
  const dateMap = {};
  events.forEach(e => { const day = e.clicked_at.split('T')[0]; dateMap[day] = (dateMap[day] || 0) + 1; });
  const time_series = Object.keys(dateMap).sort().map(day => ({ date: day, clicks: dateMap[day] }));

  const deviceMap = {}; events.forEach(e => { deviceMap[e.device] = (deviceMap[e.device] || 0) + 1; });
  const total = events.length || 1;
  const devices = Object.keys(deviceMap).map(d => ({ name: d, count: deviceMap[d], percentage: parseFloat(((deviceMap[d] / total) * 100).toFixed(1)) }));

  const browserMap = {}; events.forEach(e => { browserMap[e.browser] = (browserMap[e.browser] || 0) + 1; });
  const browsers = Object.keys(browserMap).map(b => ({ name: b, count: browserMap[b] }));

  const COUNTRY_COORDS = {
    'United States': { lat: 37.0902, lng: -95.7129 },
    'Germany': { lat: 51.1657, lng: 10.4515 },
    'India': { lat: 20.5937, lng: 78.9629 },
    'United Kingdom': { lat: 55.3781, lng: -3.4360 },
    'Japan': { lat: 36.2048, lng: 138.2529 },
    'Canada': { lat: 56.1304, lng: -106.3468 },
    'France': { lat: 46.2276, lng: 2.2137 }
  };

  const countryMap = {}; events.forEach(e => { countryMap[e.country] = (countryMap[e.country] || 0) + 1; });
  const countries = Object.keys(countryMap).map(c => ({
    country: c,
    clicks: countryMap[c],
    lat: COUNTRY_COORDS[c] ? COUNTRY_COORDS[c].lat : 0,
    lng: COUNTRY_COORDS[c] ? COUNTRY_COORDS[c].lng : 0
  })).sort((a, b) => b.clicks - a.clicks);

  res.json({
    short_code: code,
    long_url: link.long_url,
    long_url_b: link.long_url_b,
    is_ab_test: link.is_ab_test,
    split_ratio_a: link.split_ratio_a,
    clicks_a: link.clicks_a || events.filter(e => e.variant === 'A').length,
    clicks_b: link.clicks_b || events.filter(e => e.variant === 'B').length,
    has_password: Boolean(link.password),
    is_single_use: Boolean(link.is_single_use),
    used: Boolean(link.used),
    total_clicks: events.length,
    unique_visitors: new Set(events.map(e => e.ip)).size,
    created_at: link.created_at,
    time_series,
    devices,
    browsers,
    countries,
    recent_clicks: events.slice(-10).reverse()
  });
});

// ----------------------------------------------------
// 5. Password Authentication & Validation Handler
// ----------------------------------------------------

// Password Verification Form Page Renderer (ECR-03)
function renderPasswordPage(code, errorMessage = null) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Protected Link — Shawty</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #080C14;
      color: #FFFFFF;
      font-family: 'Montserrat', sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: rgba(13,19,32,0.88);
      backdrop-filter: blur(24px);
      border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 16px 48px rgba(0,0,0,0.6);
      border-radius: 24px;
      padding: 40px;
      max-width: 440px;
      width: 100%;
      text-align: center;
    }
    .lock-icon {
      width: 60px; height: 60px; border-radius: 20px;
      background: rgba(56,189,248,0.1);
      border: 1px solid rgba(56,189,248,0.25);
      display: flex; align-items: center; justify-content: center;
      font-size: 28px; margin: 0 auto 20px;
    }
    h1 { font-size: 24px; font-weight: 600; margin-bottom: 8px; color: #fff; }
    p { font-size: 13.5px; color: rgba(255,255,255,0.6); margin-bottom: 24px; font-weight: 300; line-height: 1.6; }
    code { font-family: 'JetBrains Mono', monospace; color: #38BDF8; background: rgba(56,189,248,0.1); padding: 3px 8px; border-radius: 6px; }
    .input-row { margin-bottom: 20px; text-align: left; }
    label { display: block; font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255,255,255,0.5); margin-bottom: 8px; }
    input[type="password"] {
      width: 100%;
      background: #0D1320;
      border: 1px solid #263044;
      border-radius: 14px;
      padding: 14px 18px;
      color: #fff;
      font-size: 15px;
      outline: none;
      font-family: inherit;
      transition: border-color 0.2s;
    }
    input[type="password"]:focus { border-color: #38BDF8; box-shadow: 0 0 0 3px rgba(56,189,248,0.15); }
    .btn {
      width: 100%;
      background: linear-gradient(135deg, #38BDF8, #818CF8);
      color: #080C14;
      font-weight: 700;
      font-size: 14.5px;
      padding: 15px;
      border: none;
      border-radius: 14px;
      cursor: pointer;
      font-family: inherit;
      transition: all 0.2s;
    }
    .btn:hover { filter: brightness(1.1); box-shadow: 0 4px 20px rgba(56,189,248,0.3); }
    .error-msg {
      background: rgba(239,68,68,0.12);
      border: 1px solid rgba(239,68,68,0.3);
      color: #FCA5A5;
      padding: 12px 16px;
      border-radius: 12px;
      font-size: 13px;
      margin-bottom: 20px;
      text-align: left;
      font-weight: 400;
    }
    .footer-link { margin-top: 24px; font-size: 12px; color: rgba(255,255,255,0.4); text-decoration: none; display: inline-block; }
    .footer-link:hover { color: #fff; }
  </style>
</head>
<body>
  <div class="card">
    <div class="lock-icon">🔒</div>
    <h1>Protected Link</h1>
    <p>The link <code>/${code}</code> is password protected. Enter the access password to continue.</p>

    ${errorMessage ? `<div class="error-msg">⚠️ ${errorMessage}</div>` : ''}

    <form method="POST" action="/${code}">
      <div class="input-row">
        <label for="pwd">Access Password</label>
        <input type="password" id="pwd" name="password" placeholder="Enter password..." required autofocus />
      </div>
      <button type="submit" class="btn">Unlock & Redirect →</button>
    </form>
    <a href="/" class="footer-link">← Return to Shawty Home</a>
  </div>
</body>
</html>`;
}

// POST /:code (Handles password form submissions)
app.post('/:code', (req, res) => {
  const code = req.params.code;
  const passwordInput = req.body.password;

  let link = cache.get(code) || linksDb.get(code);
  if (!link) return res.status(404).send('Link not found');

  if (link.password && link.password !== passwordInput) {
    return res.status(401).send(renderPasswordPage(code, 'Invalid password. Please try again.'));
  }

  // Password correct — execute redirect logic
  executeRedirect(req, res, link, code);
});

// Helper function to render 410 Single-Use Consumed Page
function renderSingleUseExpiredPage(code) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link Consumed — Shawty</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;600&family=JetBrains+Mono&display=swap" rel="stylesheet">
  <style>
    body { background: #080C14; color: #fff; font-family: 'Montserrat', sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: rgba(13,19,32,0.92); border: 1px solid rgba(248,113,113,0.3); padding: 40px; border-radius: 24px; text-align: center; max-width: 440px; width: 100%; box-shadow: 0 16px 48px rgba(0,0,0,0.6); }
    .icon { font-size: 52px; margin-bottom: 16px; }
    h1 { color: #F87171; font-size: 24px; font-weight: 600; margin-bottom: 10px; }
    p { color: rgba(255,255,255,0.6); font-size: 13.5px; line-height: 1.6; margin-bottom: 24px; font-weight: 300; }
    code { font-family: 'JetBrains Mono', monospace; color: #FCA5A5; background: rgba(239,68,68,0.1); padding: 3px 8px; border-radius: 6px; }
    a { color: #38BDF8; text-decoration: none; border: 1px solid rgba(56,189,248,0.3); padding: 12px 24px; border-radius: 12px; display: inline-block; font-weight: 500; font-size: 13.5px; transition: all 0.2s; }
    a:hover { background: rgba(56,189,248,0.1); border-color: #38BDF8; color: #fff; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">🔥</div>
    <h1>Single-Use Link Consumed</h1>
    <p>The link <code>/${code}</code> was configured for one-time self-destruction and has already been accessed.</p>
    <a href="/">← Return to Shawty Home</a>
  </div>
</body>
</html>`;
}

// Helper function to perform A/B split selection and analytics queue
function executeRedirect(req, res, link, code) {
  let targetUrl = link.long_url;
  let variant = 'A';

  // Mark single-use link as consumed
  if (link.is_single_use) {
    link.used = true;
  }

  // ECR-02: A/B Testing Split Logic
  if (link.is_ab_test && link.long_url_b) {
    const roll = Math.random() * 100;
    const splitA = link.split_ratio_a || 50;
    if (roll > splitA) {
      targetUrl = link.long_url_b;
      variant = 'B';
    }
  }

  console.log(`[Redirect] 302 → ${targetUrl} (Variant ${variant})`);
  res.redirect(302, targetUrl);

  // Queue background analytics
  asyncAnalyticsQueue.push({
    short_code: code,
    timestamp: new Date().toISOString(),
    ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1',
    user_agent: req.headers['user-agent'] || '',
    referrer: req.headers['referer'] || req.headers['referrer'] || '',
    variant
  });
  processBackgroundAnalytics();
}

// ----------------------------------------------------
// 6. Hot Path: GET /:code Redirect
// ----------------------------------------------------
app.get('/:code', (req, res, next) => {
  const code = req.params.code;

  if (code.includes('.') || code === 'favicon.ico') return next();

  let link = cache.get(code);
  if (!link) {
    link = linksDb.get(code);
    if (link) cache.set(code, link);
  }

  if (!link) {
    return res.status(404).send(`<!DOCTYPE html><html><head><title>404 - Not Found</title></head>
      <body style="font-family:sans-serif;background:#080C14;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;">
        <h1 style="font-size:3rem;color:#38BDF8;">404</h1>
        <p style="color:#9CA3AF;">Short link <code>/${code}</code> does not exist or has expired.</p>
        <a href="/" style="color:#818CF8;border:1px solid #818CF8;padding:10px 20px;border-radius:8px;margin-top:20px;text-decoration:none;">← Return to Shawty</a>
      </body></html>`);
  }

  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return res.status(410).json({ error: 'Link has expired' });
  }

  // Single-Use Self-Destruct Enforcement
  if (link.is_single_use && (link.used || link.clicks >= 1)) {
    return res.status(410).send(renderSingleUseExpiredPage(code));
  }

  // ECR-03: Password Protection Check
  if (link.password) {
    const providedPwd = req.query.pwd || req.headers['x-link-password'];
    if (providedPwd && providedPwd === link.password) {
      // Authenticated via query/header
      return executeRedirect(req, res, link, code);
    }
    // Render password authentication prompt
    return res.send(renderPasswordPage(code));
  }

  // Normal / A/B testing redirect
  executeRedirect(req, res, link, code);
});

app.listen(PORT, () => {
  console.log(`⚡ Shawty server running at http://localhost:${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/`);
  console.log(`🔗 Demo redirect: http://localhost:${PORT}/shawty-demo`);
  console.log(`📊 Benchmark: http://localhost:${PORT}/api/benchmark`);
});
