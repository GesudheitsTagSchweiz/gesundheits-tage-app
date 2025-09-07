// netlify/functions/push-send.js (CommonJS)
const webpush = require('web-push');

const VAPID_PUBLIC  = process.env.VAPID_PUBLIC;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE;

webpush.setVapidDetails(
  'mailto:info@gesundheits-tag.com',
  VAPID_PUBLIC,
  VAPID_PRIVATE
);

const subs = global.__SUBS || (global.__SUBS = new Map());

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let payload = {};
  try { payload = JSON.parse(event.body || '{}'); } catch {}

  const message = JSON.stringify({
    title: payload.title || 'Mein Gesundheits-Tag',
    body:  payload.body  || 'Hallo! Dies ist ein Test vom Server 🎉',
    url:   payload.url   || 'https://gesundheits-tage-schweiz.netlify.app/'
  });

  const results = [];
  for (const sub of subs.values()) {
    try {
      await webpush.sendNotification(sub, message);
      results.push({ endpoint: sub.endpoint, ok: true });
    } catch (e) {
      if (e.statusCode === 410 || e.statusCode === 404) {
        subs.delete(sub.endpoint); // abgelaufene Abos aufräumen
      }
      results.push({ endpoint: sub.endpoint, ok: false, error: e.message });
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ sent: results.length, results }),
    headers: { 'Content-Type': 'application/json' }
  };
};
