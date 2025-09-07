// tools/gen-vapid.js
// Dieses Script erzeugt ein VAPID-Schlüsselpaar für Web Push.

import webpush from 'web-push';

// Falls du Node < v18 hast und "type":"module" nicht gesetzt ist,
// kannst du stattdessen folgendes verwenden:
// const webpush = require('web-push');

const keys = webpush.generateVAPIDKeys();

console.log('=== VAPID KEYS ===');
console.log('Public Key:\n', keys.publicKey);
console.log('\nPrivate Key:\n', keys.privateKey);
console.log('\nMerke dir: PUBLIC Key in index.html eintragen. PRIVATE Key bleibt geheim (später auf dem Server).');
