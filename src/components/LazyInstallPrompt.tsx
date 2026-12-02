'use client';

import dynamic from 'next/dynamic';

// The install prompt only matters on phones after some browsing: keep it out of the first load.
const InstallPrompt = dynamic(() => import('./InstallPrompt'), { ssr: false });

export default function LazyInstallPrompt({ siteTitle }: { siteTitle?: string }) {
    return <InstallPrompt siteTitle={siteTitle} />;
}
