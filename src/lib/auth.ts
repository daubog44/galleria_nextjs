async function getKey() {
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new Error('AUTH_SECRET is not defined');
    const encoder = new TextEncoder();
    return crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign', 'verify']
    );
}

// 24 hours in milliseconds
const SESSION_DURATION = 24 * 60 * 60 * 1000;

export async function createSessionToken() {
    const key = await getKey();
    const now = Date.now();
    // Sign both the payload and the timestamp
    const data = new TextEncoder().encode(`admin-authenticated:${now}`);
    const signature = await crypto.subtle.sign('HMAC', key, data);

    // Convert ArrayBuffer to Hex String
    const hashArray = Array.from(new Uint8Array(signature));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Format: v1:timestamp:signature
    return `v1:${now}:${hashHex}`;
}

export async function verifySessionToken(token: string | undefined) {
    if (!process.env.AUTH_SECRET || !token || !token.startsWith('v1:')) return false;

    // Split: ["v1", "timestamp", "signature"]
    const parts = token.split(':');
    if (parts.length !== 3) return false;

    const timestampStr = parts[1];
    const providedHash = parts[2];
    if (!/^\d+$/.test(timestampStr) || !/^[a-f0-9]{64}$/.test(providedHash)) return false;
    const timestamp = Number(timestampStr);
    if (!Number.isSafeInteger(timestamp)) return false;

    // Check expiration
    const now = Date.now();
    // Allow a small drift or just check if it's too old
    // We also check if it's in the future (with 1 minute tolerance for clock skew)
    if (now - timestamp > SESSION_DURATION || timestamp - now > 60000) {
        return false;
    }

    const key = await getKey();
    const data = new TextEncoder().encode(`admin-authenticated:${timestampStr}`);
    const signature = Uint8Array.from(providedHash.match(/../g)!, hex => parseInt(hex, 16));
    return crypto.subtle.verify('HMAC', key, signature, data);
}
