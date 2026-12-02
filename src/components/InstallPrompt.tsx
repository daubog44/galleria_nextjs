'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { X, Share, PlusSquare } from 'lucide-react';

// Offer installation only on phones, after some browsing, and never over an artwork or its inquiry button.
const promptDelay = 25_000;

interface InstallPromptProps {
    siteTitle?: string;
}

export default function InstallPrompt({ siteTitle }: InstallPromptProps) {
    const [isIOS, setIsIOS] = useState(false);
    const [isStandalone, setIsStandalone] = useState(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isVisible, setIsVisible] = useState(false);
    const pathname = usePathname();

    useEffect(() => {
        // Check local storage
        if (typeof window !== 'undefined' && localStorage.getItem('installPromptDismissed') === 'true') {
            return;
        }

        // Check if running in standalone mode (already installed)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsStandalone(isStandaloneMode);

        // Detect iOS
        const userAgent = window.navigator.userAgent.toLowerCase();
        const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
        setIsIOS(isIosDevice);

        if (isStandaloneMode || !window.matchMedia('(pointer: coarse) and (max-width: 48rem)').matches) return;
        let timer = 0;
        const reveal = () => { window.clearTimeout(timer); timer = window.setTimeout(() => setIsVisible(true), promptDelay); };

        // Handle Android/Desktop beforeinstallprompt
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const handleBeforeInstallPrompt = (e: any) => {
            e.preventDefault();
            setDeferredPrompt(e);
            reveal();
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        // Show iOS prompt with a delay
        if (isIosDevice) reveal();

        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    useEffect(() => {
        if (!('serviceWorker' in navigator)) return;
        const register = () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); };
        if (document.readyState === 'complete') register();
        else window.addEventListener('load', register, { once: true });
        return () => window.removeEventListener('load', register);
    }, []);

    const handleDismiss = () => {
        setIsVisible(false);
        localStorage.setItem('installPromptDismissed', 'true');
    };

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
            setDeferredPrompt(null);
            setIsVisible(false);
        }
    };

    if (isStandalone || !isVisible || /^\/(opera|admin)\//.test(pathname)) return null;

    // Use default title if prop is not provided
    const displayTitle = siteTitle || "Galleria Ermetica";

    return (
        <div role="dialog" aria-labelledby="install-title" className="gallery-page gallery-install fixed inset-x-3 bottom-3 z-[45] flex flex-col gap-3 border p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                    <h2 id="install-title" className="font-serif text-xl leading-tight">
                        Installa {displayTitle}
                    </h2>
                    <p className="gallery-muted mt-1 text-sm leading-relaxed">
                        Ritrova le opere dalla schermata Home.
                    </p>
                </div>
                <button
                    onClick={handleDismiss}
                    className="gallery-icon-button"
                    aria-label="Chiudi"
                >
                    <X aria-hidden="true" size={20} />
                </button>
            </div>

            {isIOS ? (
                <ol className="flex flex-col gap-2 text-sm">
                    <li>1. Tocca Condividi <Share aria-hidden="true" className="mx-1 inline h-4 w-4" /></li>
                    <li>2. Scegli <span className="font-semibold">Aggiungi alla schermata Home</span> <PlusSquare aria-hidden="true" className="mx-1 inline h-4 w-4" /></li>
                </ol>
            ) : (
                <button type="button" onClick={handleInstallClick} className="gallery-primary-link w-full">
                    Installa
                </button>
            )}
        </div>
    );
}
