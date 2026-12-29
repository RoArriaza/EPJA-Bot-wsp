// Ejecutar localmente: node scripts/generar-vapid.mjs
// Copia el resultado solo al secreto PUSH_VAPID_JWK. No guardarlo aquí ni publicarlo.
import { webcrypto } from 'node:crypto';
const {privateKey}=await webcrypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
console.log(JSON.stringify(await webcrypto.subtle.exportKey('jwk',privateKey)));
