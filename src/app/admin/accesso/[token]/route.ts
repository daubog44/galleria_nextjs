import { and, eq, gt, isNull } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { adminShareLinks } from '@/db/schema';
import { createShareCookie, hashShareToken, isShareScope, SHARE_COOKIE, shareScopes } from '@/lib/admin-share';

export const dynamic = 'force-dynamic';

// The secret link: a valid token leaves a signed cookie for its section and opens it.
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const invalid = () => NextResponse.redirect(new URL('/admin/login?link=scaduto', request.url), { headers: { 'Referrer-Policy': 'no-referrer' } });
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return invalid();
    const [link] = await db.select().from(adminShareLinks).where(and(
        eq(adminShareLinks.tokenHash, await hashShareToken(token)), isNull(adminShareLinks.revokedAt), gt(adminShareLinks.expiresAt, new Date()),
    )).limit(1);
    if (!link || !isShareScope(link.scope)) return invalid();
    await db.update(adminShareLinks).set({ lastUsedAt: new Date() }).where(eq(adminShareLinks.id, link.id));
    const cookie = await createShareCookie(link.id, link.scope, link.expiresAt);
    // The token leaves the address bar at once, so it does not linger in history or reach other sites.
    const response = NextResponse.redirect(new URL(shareScopes[link.scope].home, request.url), { headers: { 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' } });
    response.cookies.set(SHARE_COOKIE, cookie.value, {
        httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/admin', expires: cookie.expires,
    });
    return response;
}
