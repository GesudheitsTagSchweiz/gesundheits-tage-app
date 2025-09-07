// netlify/functions/push-subscribe.js (CommonJS)
const subs = global.__SUBS || (global.__SUBS = new Map());

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    const sub = JSON.parse(event.body || '{}');
    if (!sub || !sub.endpoint) {
      return { statusCode: 400, body: 'Invalid subscription' };
    }
    subs.set(sub.endpoint, sub);
    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, count: subs.size }),
      headers: { 'Content-Type': 'application/json' }
    };
  } catch (e) {
    return { statusCode: 500, body: e.message };
  }
};
