'use strict';

const http = require('http');
const https = require('https');

function request(url, method, body) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https://') ? https : http;
    const payload = body ? new URLSearchParams(body).toString() : null;
    const req = lib.request(url, {
      method,
      headers: payload ? {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(payload),
      } : {},
    }, (res) => {
      res.on('data', () => {});
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function run(baseUrl, iterations, sleepMs) {
  for (let i = 0; i < iterations; i += 1) {
    try {
      const userId = `user-${Math.floor(Math.random() * 9000 + 1000)}`;
      await request(`${baseUrl}/`, 'GET');
      await request(`${baseUrl}/cart`, 'POST', { product_id: '66VCHSJNUP', quantity: '1' });
      await request(`${baseUrl}/cart/checkout`, 'POST', {
        email: 'otel@example.com',
        street_address: '123 OTel Street',
        zip_code: '10001',
        city: 'New York',
        state: 'NY',
        country: 'US',
        credit_card_number: '4111111111111111',
        credit_card_expiration_month: '12',
        credit_card_expiration_year: '2030',
        credit_card_cvv: '123',
        user_id: userId,
      });
      process.stdout.write(`[${i + 1}/${iterations}] flow sent ${userId}\n`);
    } catch (err) {
      process.stderr.write(`[${i + 1}/${iterations}] failed ${err.message}\n`);
    }
    await new Promise((r) => setTimeout(r, sleepMs));
  }
}

const args = process.argv.slice(2);
const baseArgIndex = args.indexOf('--base-url');
const baseUrl = baseArgIndex >= 0 ? args[baseArgIndex + 1] : null;
if (!baseUrl) {
  process.stderr.write('Usage: node generate-traffic.js --base-url http://frontend\n');
  process.exit(1);
}
run(baseUrl.replace(/\/$/, ''), 50, 500).catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
});
