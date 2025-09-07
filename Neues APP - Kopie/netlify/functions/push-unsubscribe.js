// netlify/functions/push-unsubscribe.js (CommonJS)
const subs = global.__SUBS || (global.__SUBS = new Map());

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    const { endpoint } = JSON.parse(event.body || '{}');
    if (endpoint) subs.delete(endpoint);
    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, count: subs.size }),
      headers: { 'Content-Type': 'application/json' }
    };
  } catch (e) {
    return { statusCode: 500, body: e.message };
  }
};
