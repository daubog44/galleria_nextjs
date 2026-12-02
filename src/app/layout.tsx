import type { Metadata } from "next";
import { Montserrat, Fraunces } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { getSiteUrl } from "@/lib/utils";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/theme-provider";
import Script from "next/script";
import BackToTop from "@/components/BackToTop";
import LazyInstallPrompt from '@/components/LazyInstallPrompt';
import { artistIdentity, SITE_NAME } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { getSettings } from '@/app/actions';
import { getStudioContact } from '@/lib/studio-contact';

const montserrat = Montserrat({
    subsets: ["latin"],
    variable: "--font-montserrat",
});

// Soft, volumetric display serif: echoes the rounded cylinders in Gianmi's paintings.
const fraunces = Fraunces({
    subsets: ["latin"],
    axes: ["SOFT"],
    variable: "--font-display",
    // Headings can swap in after the first painting, which is the largest element on most pages.
    preload: false,
});

export const metadata: Metadata = {
    title: SITE_NAME,
    description: 'Galleria online e portfolio artistico di Gianmario Ferrari, in arte Gianmi.',
    metadataBase: new URL(getSiteUrl()),
    icons: {
        icon: '/icon.png',
        apple: '/apple-icon.png',
    },
};

export default async function RootLayout({
    children,
    modal,
}: Readonly<{
    children: React.ReactNode;
    modal: React.ReactNode;
}>) {
    const [setting, contact] = await Promise.all([getSettings(), getStudioContact()]);

    return (
        <html lang="it" suppressHydrationWarning>
            <body className={`${montserrat.variable} ${fraunces.variable} font-sans antialiased flex flex-col min-h-screen`}>
                <JsonLd data={{ '@context': 'https://schema.org', ...artistIdentity(setting.email) }} />
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    <Navbar siteTitle={setting.navbarTitle || undefined} contact={{ whatsapp: contact.whatsapp, email: contact.email ?? undefined }} />
                    <main className="flex-grow">
                        {children}
                        {modal}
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
