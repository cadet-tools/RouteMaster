'use strict';
// A made-up licence server for browser tests: its own key, the same answers as the real one (private repository, licences/worker.mjs).
// seed(context) also puts a full licence on the device, so that an existing test passes the question before new work in a deployed environment.
const { webcrypto: { subtle } } = require('node:crypto');
const b64 = x => Buffer.from(x).toString('base64url'), rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, sec = () => Math.floor(Date.now() / 1000), DAY = 86400;
const KEY = 'route-suite:license:v1';
async function maker(kid = 'test') {
    const pair = await subtle.generateKey(rsa, true, ['sign', 'verify']), jwk = { ...await subtle.exportKey('jwk', pair.publicKey), kid };
    const sign = async claims => { const text = b64(JSON.stringify({ alg: 'RS256', kid })) + '.' + b64(JSON.stringify(claims)); return text + '.' + b64(await subtle.sign(rsa.name, pair.privateKey, Buffer.from(text))); };
    const claims = (state, ends = null, more = {}) => { const full = ['licence', 'trial', 'transition'].includes(state), grace_until = full && ends ? ends + (state === 'licence' ? 14 * DAY : 0) : ends; return { iss: 'routemaster-licences', aud: 'routemaster', sub: '1', state, plan: full ? 'full' : null, features: full ? ['*'] : [], can_try: false, iat: sec(), exp: Math.min(sec() + 30 * DAY, grace_until ?? Infinity), ends, grace_until, ...more }; };
    const entry = async (c, more = {}) => JSON.stringify({ certificate: await sign(c), claims: c, jwk, email: 'vaditajs@example.invalid', checked: Date.now(), seen: Date.now(), ...more });
    return { jwk, sign, claims, entry };
}
let full;
async function seed(context) {
    full ||= (async () => { const m = await maker(); return m.entry(m.claims('licence')); })();
    await context.addInitScript(([key, value]) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, value); } catch { } }, [KEY, await full]);
}
module.exports = { maker, seed, sec, DAY, KEY };
