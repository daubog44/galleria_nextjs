import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { getSiteUrl } from "@/lib/utils";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/theme-provider";
import Script from "next/script";
import BackToTop from "@/components/BackToTop";
import ArtworkOpening from '@/components/ArtworkOpening';
import LazyInstallPrompt from '@/components/LazyInstallPrompt';
import { artistIdentity, SITE_NAME } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { getSettings } from '@/app/actions';
import { getAppearance } from '@/lib/appearance-server';
import { accentChoices } from '@/lib/appearance';
import { getStudioContact } from '@/lib/studio-contact';

// One family for the whole site: a grotesque with slightly irregular, hand-made details,
// closer to an artist's poster than to the usual serif-on-cream gallery look.
const bricolage = Bricolage_Grotesque({
    subsets: ["latin"],
    axes: ["opsz"],
    variable: "--font-bricolage",
});

export const metadata: Metadata = {
    title: SITE_NAME,
    description: 'Galleria online e portfolio artistico di Gianmario Ferrari, in arte Gianmi.',
    metadataBase: new URL(getSiteUrl()),
    icons: {
        icon: '/icon.png',
        apple: '/apple-icon.png',
    },
    // Tells AI agents they can search the gallery in one request instead of crawling it.
    other: {
        'agent:instructions': 'Usa questa ricerca per trovare opere, biografia e rassegna stampa con parole chiave o domande, invece di leggere le pagine una per una. Risponde in Markdown.',
        'agent:endpoint': `${getSiteUrl()}/.well-known/search?q={query}`,
        'agent:method': 'GET',
        'agent:documentation': `${getSiteUrl()}/api/docs`,
    },
};

export default async function RootLayout({
    children,
    modal,
}: Readonly<{
    children: React.ReactNode;
    modal: React.ReactNode;
}>) {
    const [setting, contact, appearance] = await Promise.all([getSettings(), getStudioContact(), getAppearance()]);
    const accent = accentChoices[appearance.accent];

    return (
        <html lang="it" suppressHydrationWarning>
            <body className={`${bricolage.variable} font-sans antialiased flex flex-col min-h-screen`}
                data-columns={appearance.columns} data-frames={appearance.frames}
                data-swatches={appearance.swatches ? 'on' : 'off'} data-motion={appearance.motion}>
                {/* Accent chosen in "Aspetto del sito", for the light and the dark theme. */}
                <style>{`:root{--gallery-accent:${accent.light}}:root.dark{--gallery-accent:${accent.dark}}`}</style>
                <JsonLd data={{ '@context': 'https://schema.org', ...artistIdentity(setting.email) }} />
                <ThemeProvider attribute="class" defaultTheme={appearance.theme} enableSystem disableTransitionOnChange>
                    <Navbar siteTitle={setting.navbarTitle || undefined} contact={{ whatsapp: contact.whatsapp, email: contact.email ?? undefined }} />
                    <main className="flex-grow">
                        {children}
                        {modal}
                        <ArtworkOpening />
                    </main>
                    <Footer />
                    <BackToTop />
                    <LazyInstallPrompt siteTitle={setting.navbarTitle || undefined} />
                </ThemeProvider>
                {process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL && process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
                    <Script
                        src={process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL}
                        data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
                        strategy="lazyOnload"
                    />
                )}
            </body>
        </html>
    );
}
