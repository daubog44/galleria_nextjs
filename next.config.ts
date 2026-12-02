import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    serverExternalPackages: ['pdfkit'],
    outputFileTracingIncludes: {
        '/*': ['./node_modules/@img/sharp-linux-x64/**/*', './node_modules/@img/sharp-libvips-linux-x64/**/*'],
        '/catalogo.pdf': ['./node_modules/pdfkit/js/data/**/*', './node_modules/pdfkit/js/standard-fonts/**/*'],
    },

    experimental: {
        // The stylesheet is small: inlining it removes a render-blocking request before the first painting.
        inlineCss: true,
        proxyClientMaxBodySize: '50mb',
        serverActions: {
            bodySizeLimit: '50mb',
        },
        // Netlify's restored build cache can reuse an outdated PostCSS output.
        turbopackFileSystemCacheForBuild: false,
        webpackMemoryOptimizations: true,
    },
    images: {
        qualities: [65, 75],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**',
            },
        ],
    },
    reactCompiler: true,

    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff',
                    },
                    {
                        key: 'X-XSS-Protection',
                        value: '1; mode=block',
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'strict-origin-when-cross-origin',
                    },
                    ...(process.env.GALLERY_PREVIEW === '1' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
                ],
            },
            {
                source: '/sw.js',
                headers: [
                    {
                        key: 'Content-Type',
                        value: 'application/javascript; charset=utf-8',
                    },
                    {
                        key: 'Cache-Control',
                        value: 'no-cache, no-store, must-revalidate',
                    },
                    {
                        key: 'Content-Security-Policy',
                        value: "default-src 'self'; script-src 'self'",
                    },
                ],
            },
        ]
    },

    async rewrites() {
        return [
            {
                source: '/paintings/:path*',
                destination: '/sitedata/paintings/:path*',
            },
            {
                source: '/icon.png',
                destination: '/sitedata/icon.png',
            },
            {
                source: '/apple-icon.png',
                destination: '/sitedata/icon-192x192.png',
            },
            {
                source: '/icon-192x192.png',
                destination: '/sitedata/icon-192x192.png',
            },
            {
                source: '/icon-512x512.png',
                destination: '/sitedata/icon-512x512.png',
            },
        ];
    },
};

export default nextConfig;
