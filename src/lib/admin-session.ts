import { and, eq, gt, isNull } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { db } from '@/db';
import { adminShareLinks } from '@/db/schema';
import { verifySessionToken } from '@/lib/auth';
import { readShareCookie, SHARE_COOKIE, type ShareScope } from '@/lib/admin-share';

// Who is in the back office: the owner (password) or a guest from a secret link, limited to its section.
export async function getAdminAccess(): Promise<{ owner: true } | { owner: false; scope: ShareScope; label: string } | null> {
    const store = await cookies();
    if (await verifySessionToken(store.get('admin_session')?.value)) return { owner: true };
    const share = await readShareCookie(store.get(SHARE_COOKIE)?.value);
    if (!share) return null;
    // The database has the last word, so a revoked link stops working at once, not when its cookie ends.
    const [link] = await db.select({ label: adminShareLinks.label, scope: adminShareLinks.scope }).from(adminShareLinks)
        .where(and(eq(adminShareLinks.id, share.linkId), isNull(adminShareLinks.revokedAt), gt(adminShareLinks.expiresAt, new Date()))).limit(1);
    return link && link.scope === share.scope ? { owner: false, scope: share.scope, label: link.label } : null;
}

// section: the part of the panel an action belongs to. 'owner' is reserved to the password login;
// no section means any signed-in user (shared helpers such as AI suggestions).
// A list of sections means any of them may use the action (e.g. the catalogue page's own actions).
export async function requireAdminSession(section?: ShareScope | 'owner' | ShareScope[]) {
    const access = await getAdminAccess();
    if (!access) throw new Error('Sessione amministratore scaduta.');
    if (access.owner || section === undefined) return;
    const allowed = Array.isArray(section) ? section : [section];
    if (allowed.includes('owner') || (access.scope !== 'all' && !allowed.includes(access.scope))) {
        throw new Error('Questo accesso condiviso non comprende questa sezione.');
    }
}
