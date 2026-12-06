export declare const SESSION_COOKIE = "tinyur_session";
export declare const API_KEY_PREFIX = "tur_live_";
export interface JwtUserPayload {
    sub: string;
    email: string;
    name: string;
    exp?: number;
}
export declare function hashApiKey(rawKey: string): string;
export declare function verifyHs256Jwt(token: string): JwtUserPayload | null;
export declare function extractCookie(cookieHeader: string | undefined, name: string): string | null;
