// Erzeugt ein VAPID-Schlüsselpaar für Web Push (P-256), base64url.
// Public Key -> config.js (öffentlich). Private Key -> nur Supabase Vault, nie ins Repo.
// Aufruf: node tools/make-vapid.js > <außerhalb des Repos>/vapid.json
const { generateKeyPairSync } = require('crypto');
const jwk = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'jwk' });
const b = (s) => Buffer.from(s, 'base64url');
const publicKey = Buffer.concat([Buffer.from([4]), b(jwk.x), b(jwk.y)]).toString('base64url');
const privateKey = jwk.d;
if (b(publicKey).length !== 65 || b(privateKey).length !== 32) throw new Error('VAPID: falsche Schlüssellänge');
console.log(JSON.stringify({ publicKey, privateKey }));
