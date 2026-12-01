import type { Metadata } from "next";
import { Montserrat, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { getSiteUrl } from "@/lib/utils";
import Footer from "@/components/Footer";
import { ThemeProvider } from "@/components/theme-provider";
import Script from "next/script";
import BackToTop from "@/components/BackToTop";
import { Toaster } from 'sonner';
import InstallPrompt from '@/components/InstallPrompt';
import { artistIdentity, SITE_NAME } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { getSettings } from '@/app/actions';

const montserrat = Montserrat({
    subsets: ["latin"],
    variable: "--font-montserrat",
});

const cormorant = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-cormorant-garamond",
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
    const setting = await getSettings();

    return (
        <html lang="it" suppressHydrationWarning>
            <body className={`${montserrat.variable} ${cormorant.variable} font-sans antialiased flex flex-col min-h-screen`}>
                <JsonLd data={{ '@context': 'https://schema.org', ...artistIdentity(setting.email) }} />
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    <Navbar siteTitle={setting.navbarTitle || undefined} />
                    <main className="flex-grow">
                        {children}
                        {modal}
                    </main>
                    <Footer />
                    <BackToTop />
                    <InstallPrompt siteTitle={setting.navbarTitle || undefined} />
                    <Toaster richColors position="top-center" />
                </ThemeProvider>
                {process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL && process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
                    <Script
                        src={process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL}
                        data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
                        strategy="afterInteractive"
                    />
                )}
            </body>
        </html>
    );
}
