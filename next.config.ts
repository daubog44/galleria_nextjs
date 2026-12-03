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
                // Machine-readable resources for agents (RFC 8288, RFC 9727), and a reminder that the
                // pages have a Markdown version.
                source: '/',
                headers: [
                    {
                        key: 'Link',
                        value: [
                            '</.well-known/api-catalog>; rel="api-catalog"',
                            '</api/openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"',
                            '</api/docs>; rel="service-doc"; type="text/markdown"',
                            '</llms.txt>; rel="describedby"; type="text/markdown"',
                            '</sitemap.xml>; rel="sitemap"; type="application/xml"',
                        ].join(', '),
                    },
                    { key: 'Vary', value: 'Accept' },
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
            // Browsers and search engines ask for /favicon.ico even when the page names its icons.
            {
                source: '/favicon.ico',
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
