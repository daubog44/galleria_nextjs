import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from './lib/auth';
import { pathAllowed, readShareCookie, shareScopes, SHARE_COOKIE } from './lib/admin-share';

// Agents that ask for Markdown get the same page as text: the rewrite keeps the address unchanged.
function wantsMarkdown(request: NextRequest) {
    const accept = request.headers.get('accept') ?? '';
    return /(^|,)\s*text\/markdown/i.test(accept) && !/(^|,)\s*text\/html/i.test(accept.split(/,\s*/).slice(0, 1).join());
}

export default async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (!pathname.startsWith('/admin')) {
        if (!wantsMarkdown(request)) return NextResponse.next();
        const url = request.nextUrl.clone();
        url.pathname = '/md' + (pathname === '/' ? '' : pathname);
        return NextResponse.rewrite(url);
    }
    // The login page and the secret-link entrance are open.
    if (pathname === '/admin/login' || pathname.startsWith('/admin/accesso/')) return NextResponse.next();

    if (await verifySessionToken(request.cookies.get('admin_session')?.value)) return NextResponse.next();

    // A guest from a secret link may open its own section; elsewhere it is sent back to it.
    // Revocation is checked against the database by every page and action (requireAdminSession).
    const share = await readShareCookie(request.cookies.get(SHARE_COOKIE)?.value);
    if (share) {
        if (pathAllowed(share.scope, pathname)) {
            // Tells the admin layout that this page was opened by a link, so it checks the link is still valid.
            const headers = new Headers(request.headers);
            headers.set('x-admin-shared', '1');
            return NextResponse.next({ request: { headers } });
        }
        return NextResponse.redirect(new URL(shareScopes[share.scope].home, request.url));
    }
    return NextResponse.redirect(new URL('/admin/login', request.url));
}

export const config = {
    matcher: ['/admin/:path*', '/', '/opera/:slug', '/biografia', '/stile', '/contatti', '/acquista-quadri', '/opere'],
};
