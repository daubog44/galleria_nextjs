import AdminSidebar from '@/components/admin/AdminSidebar';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdminAccess } from '@/lib/admin-session';
import { Toaster } from 'sonner';

import { Metadata } from 'next';

export const metadata: Metadata = {
    robots: {
        index: false,
        follow: false,
    },
};

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // A guest from a secret link sees only its section in the menu.
    const access = await getAdminAccess().catch(() => null);
    // A revoked or expired link closes the panel at once, even while its cookie lasts.
    if (!access && (await headers()).get('x-admin-shared') === '1') redirect('/admin/login?link=scaduto');
    const shared = access && !access.owner ? { scope: access.scope, label: access.label } : null;
    return (
        <div className="admin-shell min-h-screen bg-gray-100 dark:bg-neutral-900 flex flex-col md:flex-row">
            <Toaster richColors position="top-center" />
            <AdminSidebar shared={shared} />

            {/* Main Content */}
            <main className="flex-1 p-4 md:p-8 overflow-y-auto h-[calc(100vh-64px)] md:h-screen">
                {children}
            </main>
        </div>
    );
}
