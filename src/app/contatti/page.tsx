import PublicPageHeading from '@/components/PublicPageHeading';
import { Metadata } from "next";
import { ArrowUpRight, Mail, Phone, Instagram, Facebook, MessageCircle, Twitter, Linkedin, Youtube, Globe } from 'lucide-react';

import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { getSettings, getExternalLinks } from "@/app/actions";

export async function generateMetadata(): Promise<Metadata> {
    const seo = await getPageSeo('contact');
    return pageMetadata({
        path: '/contatti',
        title: seo?.title || `Contatti | ${SITE_NAME}`,
        description: seo?.description || 'Contatta Gianmario Ferrari per informazioni sulle opere e sugli acquisti.',
    });
}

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

export const dynamic = 'force-static';

export default async function Contact() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const setting: any = await getSettings();
    const links = await getExternalLinks();
    const seo = await getPageSeo('contact');

    const contacts = [
        ...(setting.email ? [{ href: `mailto:${setting.email}`, label: 'Email', value: setting.email, Icon: Mail, external: false }] : []),
        ...(setting.phone ? [{ href: `tel:${setting.phone}`, label: 'Telefono', value: setting.phone, Icon: Phone, external: false }] : []),
        ...links.map(link => ({
            href: link.url,
            label: link.label,
            value: null,
            Icon: ICONS[link.icon as keyof typeof ICONS] || Globe,
            external: true,
        })),
    ];

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: seo?.title || 'Contatti',
        description: seo?.description || 'Contattami',
        url: absoluteUrl('/contatti'),
        inLanguage: 'it',
        mainEntity: {
            '@type': 'Person',
            '@id': absoluteUrl('/biografia#artista'),
            name: ARTIST_NAME,
            email: setting.email,
            telephone: setting.phone,
            sameAs: links.map(l => l.url)
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <PublicPageHeading title={seo?.h1 || "Contatti"} subtitle={seo?.subtitle || seo?.description || "Per informazioni, collaborazioni o appuntamenti in galleria, non esitare a contattarmi."} />
                <ul className="gallery-contact-list mx-auto max-w-3xl" aria-label="Contatti e profili">
                    {contacts.map(({ href, label, value, Icon, external }) => (
                        <li key={href}>
                            <a
                                href={href}
                                target={external ? '_blank' : undefined}
                                rel={external ? 'noopener noreferrer' : undefined}
                                className="gallery-contact-link"
                            >
                                <Icon aria-hidden="true" size={22} />
                                <span>
                                    <span className="gallery-contact-label">{label}</span>
                                    {value && <span className="gallery-contact-value">{value}</span>}
                                </span>
                                <ArrowUpRight aria-hidden="true" size={18} />
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
