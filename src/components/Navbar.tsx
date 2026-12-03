'use client';

import { Menu, Moon, Sun, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { ListButton } from './ArtworkList';

const navLinks = [
    { name: 'Galleria', href: '/' },
    { name: 'Acquista', href: '/acquista-quadri' },
    { name: 'Biografia', href: '/biografia' },
    { name: 'Dicono di me', href: '/stile' },
    { name: 'Contatti', href: '/contatti' },
];

// The wordmark: every "i" is dotted with a pure-colour sphere outlined in ink, as in Gianmi's paintings.
const dotColours = ['var(--gallery-red)', 'var(--gallery-yellow)', 'var(--gallery-blue)', 'var(--gallery-green)'];

function Wordmark({ text, offset = 0 }: { text: string; offset?: number }) {
    let dot = offset;
    return (
        <>
            {[...text].map((char, index) => char === 'i'
                ? <span key={index} className="wordmark-i" style={{ '--dot': dotColours[dot++ % dotColours.length] } as React.CSSProperties}>i</span>
                : char)}
        </>
    );
}

export default function Navbar({ siteTitle = 'Galleria Ermetica', contact }: { siteTitle?: string; contact?: { whatsapp?: string; email?: string } }) {
    const [isOpen, setIsOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const { setTheme, resolvedTheme } = useTheme();
    const pathname = usePathname();

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') setIsOpen(false);
        }

        const desktop = window.matchMedia('(min-width: 48rem)');
        function closeOnDesktop(event: MediaQueryListEvent) {
            if (event.matches) setIsOpen(false);
        }

        document.addEventListener('keydown', closeOnEscape);
        desktop.addEventListener('change', closeOnDesktop);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', closeOnEscape);
            desktop.removeEventListener('change', closeOnDesktop);
        };
    }, [isOpen]);

    if (pathname.startsWith('/admin')) return null;

    const isDark = mounted && resolvedTheme === 'dark';

    // The new theme opens from an oval grown out of the button, like an artwork opening from the wall.
    function switchTheme(button: HTMLElement) {
        const next = isDark ? 'light' : 'dark';
        const apply = () => {
            const root = document.documentElement;
            root.classList.toggle('dark', next === 'dark');
            root.classList.toggle('light', next === 'light');
            root.style.colorScheme = next;
            setTheme(next);
        };
        const transitions = document as Document & { startViewTransition?: (update: () => void) => unknown };
        if (!transitions.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches
            || document.body.dataset.motion === 'reduced') {
            apply();
            return;
        }
        const rect = button.getBoundingClientRect();
        document.documentElement.style.setProperty('--theme-x', `${rect.left + rect.width / 2}px`);
        document.documentElement.style.setProperty('--theme-y', `${rect.top + rect.height / 2}px`);
        transitions.startViewTransition(apply);
    }
    const MenuIcon = isOpen ? X : Menu;
    const titleParts = siteTitle.trim().split(/\s+/);
    const lastWord = titleParts.length > 1 ? titleParts.pop() : '';

    function isCurrent(href: string) {
        return pathname === href || (href === '/' ? /^\/oper[ae]\//.test(pathname) : pathname.startsWith(href + '/'));
    }

    return (
        <nav aria-label="Navigazione principale" className="site-nav sticky top-0 z-40 border-b">
            <div className="gallery-shell flex h-16 items-center justify-between gap-3 md:h-[4.5rem]">
                <Link href="/" prefetch={false} className="min-w-0 font-serif text-[1.7rem] font-semibold leading-none text-balance" onClick={() => setIsOpen(false)}>
                    <span className="sr-only">{siteTitle}</span><span aria-hidden="true"><Wordmark text={titleParts.join(' ')} />{lastWord && <> <span className="gallery-nav-brand-accent"><Wordmark text={lastWord} offset={[...titleParts.join(' ')].filter(char => char === 'i').length} /></span></>}</span>
                </Link>

                <div className="flex shrink-0 items-center gap-2 md:gap-6">
                    <div className="hidden items-center gap-6 md:flex lg:gap-8">
                        {navLinks.map(link => (
                            <Link key={link.href} href={link.href} aria-current={isCurrent(link.href) ? 'page' : undefined} className="site-nav-link text-sm font-medium">
                                {link.name}
                            </Link>
                        ))}
                    </div>
                    <ListButton whatsapp={contact?.whatsapp} email={contact?.email} />
                    <button
                        type="button"
                        onClick={event => switchTheme(event.currentTarget)}
                        className="gallery-icon-button theme-toggle"
                        aria-label={isDark ? 'Attiva tema chiaro' : 'Attiva tema scuro'}
                    >
                        {/* Both icons stay in place; the theme class on <html> turns one in and the other out. */}
                        <Sun aria-hidden="true" size={18} className="theme-toggle-sun" />
                        <Moon aria-hidden="true" size={18} className="theme-toggle-moon" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsOpen(!isOpen)}
                        className="gallery-icon-button gallery-menu-toggle"
                        aria-label={isOpen ? 'Chiudi menu' : 'Apri menu'}
                        aria-expanded={isOpen}
                        aria-controls="menu-mobile"
                    >
                        <MenuIcon aria-hidden="true" size={20} />
                    </button>
                </div>
            </div>

            <div id="menu-mobile" hidden={!isOpen} className="site-menu fixed inset-x-0 bottom-0 top-16 overflow-y-auto border-t py-5 md:hidden">
                {navLinks.map(link => (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={isCurrent(link.href) ? 'page' : undefined}
                        onClick={() => setIsOpen(false)}
                        className="site-nav-link gallery-rule block border-b py-4 font-serif text-3xl font-semibold"
                    >
                        {link.name}
                    </Link>
                ))}
            </div>
        </nav>
    );
}
