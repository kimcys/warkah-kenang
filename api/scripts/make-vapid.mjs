#!/usr/bin/env node
// Makes the key pair push notifications are signed with (VAPID). Run it once per environment and keep the pair: with a new pair every
// device has to switch notifications on again. Set both on the Worker from api/:
//   npx wrangler secret put VAPID_PUBLIC_KEY
//   npx wrangler secret put VAPID_PRIVATE_KEY
import { webcrypto } from "node:crypto";
const pair = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
console.log(`VAPID_PUBLIC_KEY=${Buffer.from(await webcrypto.subtle.exportKey("raw", pair.publicKey)).toString("base64url")}`);
console.log(`VAPID_PRIVATE_KEY=${(await webcrypto.subtle.exportKey("jwk", pair.privateKey)).d}`);
