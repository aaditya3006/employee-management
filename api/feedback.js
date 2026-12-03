'use strict';

const https = require('https');

const MAX_BODY_BYTES = 16 * 1024;
const MAX_MESSAGE_LENGTH = 3000;
const DEFAULT_RECIPIENT = '211adityaraj@gmail.com';
const ABUSIVE_WORDS = [
  'asshole', 'bastard', 'bitch', 'bullshit', 'cunt', 'dick', 'faggot',
  'fuck', 'motherfucker', 'nigger', 'piss', 'prick', 'shit', 'slut',
  'whore', 'gaand', 'gandu', 'harami', 'kutta', 'madarchod', 'mc',
  'randi', 'bhosd', 'chutiya', 'bc', 'bsdk'
];

function containsAbusiveLanguage(value) {
  const normalized = String(value || '')
    .toLowerCase()
    .replace(/[\W_]+/g, ' ')
    .trim();
  return ABUSIVE_WORDS.some(word => new RegExp(`(^|\\s)${word}(?=\\s|$)`, 'i').test(normalized));
}

function sendJson(res, statusCode, payload) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(payload);
  }
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);

  return new Promise((resolve, reject) => {
    let size = 0;
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      size += Buffer.byteLength(chunk);
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function postToResend(url, apiKey, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const request = https.request(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
        'Content-Length': Buffer.byteLength(body),
        'User-Agent': 'RailSaarthi/1.0 feedback'
      }
    }, response => {
      const chunks = [];
      response.setEncoding('utf8');
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        statusCode: response.statusCode || 502,
        body: chunks.join('')
      }));
      response.on('error', reject);
    });
    request.setTimeout(12000, () => {
      request.destroy(Object.assign(new Error('Feedback email request timed out'), { name: 'AbortError' }));
    });
    request.on('error', reject);
    request.write(body);
    request.end();
  });
}

module.exports = async function feedback(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let input;
  try {
    input = await readRequestBody(req);
  } catch (error) {
    return sendJson(res, error.statusCode || 400, { error: error.message || 'Invalid request' });
  }

  const message = String(input.message || '').trim();
  const category = String(input.category || 'Suggestion').trim().slice(0, 80);
  const userName = String(input.userName || 'Not provided').trim().slice(0, 120);
  const userEmail = String(input.userEmail || 'Not provided').trim().slice(0, 160);

  if (!message) return sendJson(res, 400, { error: 'Please enter your suggestion or feedback.' });
  if (message.length > MAX_MESSAGE_LENGTH) {
    return sendJson(res, 400, { error: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.` });
  }
  if (containsAbusiveLanguage(message)) {
    return sendJson(res, 400, { error: 'Please remove abusive language before sending.' });
  }

  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  const from = String(process.env.RESEND_FROM_EMAIL || '').trim();
  if (!apiKey || !from) {
    console.error('Feedback email is not configured: missing Resend credentials.');
    return sendJson(res, 503, { error: 'Feedback is temporarily unavailable. Please try again later.' });
  }

  const recipient = String(process.env.FEEDBACK_RECIPIENT_EMAIL || DEFAULT_RECIPIENT).trim();
  const subject = `[RailSaarthi Feedback] ${category}`;
  const content = [
    `Category: ${category}`,
    `From: ${userName}`,
    `User email: ${userEmail}`,
    '',
    message
  ].join('\n');

  try {
    const response = await postToResend('https://api.resend.com/emails', apiKey, {
      from,
      to: [recipient],
      subject,
      text: content
    });
    if (response.statusCode < 200 || response.statusCode >= 300) {
      console.error('Resend rejected feedback email:', response.statusCode, response.body.slice(0, 500));
      return sendJson(res, 502, { error: 'Feedback could not be sent. Please try again later.' });
    }
    return sendJson(res, 200, { message: 'Thank you. Your feedback has been sent.' });
  } catch (error) {
    console.error('Could not send feedback email:', error);
    return sendJson(res, error.name === 'AbortError' ? 504 : 502, {
      error: 'Feedback could not be sent. Please try again later.'
    });
  }
};
