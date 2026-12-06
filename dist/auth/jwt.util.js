"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.API_KEY_PREFIX = exports.SESSION_COOKIE = void 0;
exports.hashApiKey = hashApiKey;
exports.verifyHs256Jwt = verifyHs256Jwt;
exports.extractCookie = extractCookie;
const node_crypto_1 = require("node:crypto");
exports.SESSION_COOKIE = 'tinyur_session';
exports.API_KEY_PREFIX = 'tur_live_';
function getAuthSecret() {
    const secret = process.env.AUTH_SECRET;
    if (secret && secret.length >= 16) {
        return secret;
    }
    if (process.env.NODE_ENV !== 'production') {
        return 'tinyur-dev-auth-secret-change-me';
    }
    throw new Error('AUTH_SECRET must be set to at least 16 characters');
}
function hashApiKey(rawKey) {
    return (0, node_crypto_1.createHash)('sha256').update(rawKey).digest('hex');
}
function verifyHs256Jwt(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3)
            return null;
        const [encodedHeader, encodedPayload, encodedSig] = parts;
        const headerJson = Buffer.from(encodedHeader, 'base64url').toString('utf8');
        const header = JSON.parse(headerJson);
        if (header.alg !== 'HS256')
            return null;
        const expectedSig = (0, node_crypto_1.createHmac)('sha256', getAuthSecret())
            .update(`${encodedHeader}.${encodedPayload}`)
            .digest();
        const actualSig = Buffer.from(encodedSig, 'base64url');
        if (expectedSig.length !== actualSig.length)
            return null;
        if (!(0, node_crypto_1.timingSafeEqual)(expectedSig, actualSig))
            return null;
        const payloadJson = Buffer.from(encodedPayload, 'base64url').toString('utf8');
        const payload = JSON.parse(payloadJson);
        if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
            return null;
        }
        if (typeof payload.sub !== 'string' ||
            typeof payload.email !== 'string' ||
            typeof payload.name !== 'string') {
            return null;
        }
        return {
            sub: payload.sub,
            email: payload.email,
            name: payload.name,
            exp: payload.exp,
        };
    }
    catch {
        return null;
    }
}
function extractCookie(cookieHeader, name) {
    if (!cookieHeader)
        return null;
    const pairs = cookieHeader.split(';');
    for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx === -1)
            continue;
        const key = pair.slice(0, idx).trim();
        if (key === name) {
            return decodeURIComponent(pair.slice(idx + 1).trim());
        }
    }
    return null;
}
//# sourceMappingURL=jwt.util.js.map