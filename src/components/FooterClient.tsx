'use client';

import { contactEmailHref } from '@/lib/painting-commerce';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Mail, Phone, Instagram, Facebook, MessageCircle, Twitter, Linkedin, Youtube, Globe } from 'lucide-react';

const ICONS = {
    instagram: Instagram,
    facebook: Facebook,
    whatsapp: MessageCircle,
    twitter: Twitter,
    linkedin: Linkedin,
    youtube: Youtube,
    globe: Globe,
    mail: Mail,
    phone: Phone,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function FooterClient({ settings, links }: { settings: any, links: any[] }) {
    const currentYear = new Date().getFullYear();
    const pathname = usePathname();

    if (pathname?.startsWith('/admin')) {
        return null;
    }

    return (
        <footer className="gallery-footer py-9 md:py-12">
            <div className="gallery-shell flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="text-center md:text-left">
                    <p className="text-sm">
                        &copy; {currentYear} {settings.navbarTitle || 'Galleria Ermetica'}. Tutti i diritti riservati.
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                    {links.map((link) => {
                        const Icon = ICONS[link.icon as keyof typeof ICONS] || Globe;
                        return (
                            <a
                                key={link.id}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="gallery-icon-button"
                                aria-label={link.label}
                            >
                                <Icon aria-hidden="true" size={19} />
                            </a>
                        );
                    })}
                </div>

                <div className="flex min-w-0 flex-col items-center gap-2 text-sm md:items-end">
                    {settings.phone && (
                        <p className="flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            <a href={`tel:${settings.phone}`} className="hover:underline">
                                {settings.phone}
                            </a>
                        </p>
                    )}
                    {settings.email && (
                        <p className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            <a href={contactEmailHref(settings.email)} className="break-all hover:underline">
                                {settings.email}
                            </a>
                        </p>
                    )}
                </div>
            </div>

            <div className="gallery-shell gallery-rule mt-8 border-t pt-5 text-center text-sm md:text-left">
                <p className="leading-relaxed">
                    Questo sito utilizza <a href="https://umami.is" target="_blank" rel="noopener noreferrer" className="gallery-accent underline">Umami Analytics</a> per statistiche anonime nel pieno rispetto della privacy (nessuna raccolta di IP, nessuna condivisione dati con terze parti).
                </p>
                <Link href="/cookie-policy" className="gallery-text-link">Informativa sui cookie</Link>
            </div>
        </footer>
    );
}
