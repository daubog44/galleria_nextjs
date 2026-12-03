import { desc } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { adminShareLinks } from '@/db/schema';
import { getAdminAccess } from '@/lib/admin-session';
import { isShareScope, shareScopes } from '@/lib/admin-share';
import { revokeShareLink } from './actions';
import ShareForm from './ShareForm';

export const dynamic = 'force-dynamic';

const date = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function SharePage() {
    const access = await getAdminAccess();
    if (!access?.owner) redirect('/admin/login');
    const links = await db.select().from(adminShareLinks).orderBy(desc(adminShareLinks.createdAt)).limit(100);
    const now = new Date();

    return (
        <div className="max-w-5xl space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Accessi condivisi</h1>
                <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-400">
                    Crea un link segreto per far lavorare qualcuno sul pannello senza dargli la password. Ognuno vede solo la sezione scelta e
                    non può cambiare password, esportare i dati o creare altri link. Puoi revocarlo in qualsiasi momento.
                </p>
            </div>
            <section className="rounded-lg bg-white p-6 shadow-sm dark:bg-neutral-800">
                <ShareForm />
            </section>
            <section className="rounded-lg bg-white shadow-sm dark:bg-neutral-800">
                <h2 className="border-b border-gray-200 px-6 py-4 text-lg font-semibold text-gray-900 dark:border-neutral-700 dark:text-white">Link creati</h2>
                {links.length === 0 ? (
                    <p className="px-6 py-6 text-gray-600 dark:text-gray-400">Nessun link ancora. Il primo che crei comparirà qui.</p>
                ) : (
                    <ul role="list" className="divide-y divide-gray-200 dark:divide-neutral-700">
                        {links.map(link => {
                            const active = !link.revokedAt && link.expiresAt > now;
                            return (
                                <li key={link.id} className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">{link.label}</p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            {isShareScope(link.scope) ? shareScopes[link.scope].label : link.scope}
                                            {' · '}{link.revokedAt ? `revocato il ${date.format(link.revokedAt)}` : active ? `valido fino al ${date.format(link.expiresAt)}` : 'scaduto'}
                                            {' · '}{link.lastUsedAt ? `ultimo uso ${date.format(link.lastUsedAt)}` : 'mai usato'}
                                        </p>
                                    </div>
                                    {active && (
                                        <form action={revokeShareLink}>
                                            <input type="hidden" name="id" value={link.id} />
                                            <button type="submit" className="rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
                                                Revoca
                                            </button>
                                        </form>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </div>
    );
}
