import AdminSidebar from '@/components/admin/AdminSidebar';
import { Toaster } from 'sonner';

import { Metadata } from 'next';

export const metadata: Metadata = {
    robots: {
        index: false,
        follow: false,
    },
};

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="admin-shell min-h-screen bg-gray-100 dark:bg-neutral-900 flex flex-col md:flex-row">
            <Toaster richColors position="top-center" />
            <AdminSidebar />

            {/* Main Content */}
            <main className="flex-1 p-4 md:p-8 overflow-y-auto h-[calc(100vh-64px)] md:h-screen">
                {children}
            </main>
        </div>
    );
}
