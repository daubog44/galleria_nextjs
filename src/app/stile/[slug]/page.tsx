import { db } from '@/db';
import { reviews } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import Image from 'next/image';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { JsonLd } from '@/components/JsonLd';
import { ArrowLeft } from 'lucide-react';
import { absoluteUrl, pageMetadata, publicImageUrl } from '@/lib/seo';
import { reviewPath } from '@/lib/public-paths';
import { reviewAuthor, reviewDisclosure } from '@/lib/review-notes';

function reviewDescription(review: typeof reviews.$inferSelect) {
    return review.seoDescription || review.content.replace(/\s+/g, ' ').trim().slice(0, 160);
}

export const dynamic = 'force-static';

const getReview = unstable_cache(
    async (slug: string) => {
        try {
            const result = await db.select().from(reviews).where(eq(reviews.slug, slug)).limit(1);
            return result[0];
        } catch (error) {
            console.warn(`Database connection failed in Review page for slug ${slug}:`, error);
            return null;
        }
    },
    ['review-detail'],
    { tags: ['style'] }
);

export async function generateStaticParams() {
    try {
        const allReviews = await db.select({ slug: reviews.slug }).from(reviews);
        return allReviews
            .filter(r => r.slug)
            .map((review) => ({
                slug: review.slug,
            }));
    } catch {
        return [];
    }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const review = await getReview(slug);

    if (!review) {
        return {
            title: 'Recensione non trovata',
        };
    }

    return pageMetadata({
        path: reviewPath(slug),
        title: review.seoTitle || review.title || 'Recensione su Gianmi',
        description: reviewDescription(review),
        image: review.imageUrl,
        article: { date: review.date, author: reviewAuthor(review) },
    });
}

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const review = await getReview(slug);

    if (!review) {
        notFound();
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: review.title || review.seoTitle || 'Recensione su Gianmi',
        description: reviewDescription(review),
        url: absoluteUrl(reviewPath(slug)),
        inLanguage: 'it',
        author: reviewAuthor(review) ? { '@type': 'Person', name: reviewAuthor(review) } : undefined,
        datePublished: review.date || undefined,
        image: publicImageUrl(review.imageUrl),
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <article className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12 md:py-20">
                <Link
                    href="/stile"
                    className="gallery-back-link"
                >
                    <ArrowLeft className="size-4" />
                    Torna a Dicono di me
                </Link>

                <header className="mb-10 text-center">
                    <div className="gallery-accent flex flex-wrap items-center justify-center gap-2 text-sm font-medium mb-4">
                        <span>{review.type === 'article' ? 'Articolo' : review.type === 'post' ? 'Post' : 'Recensione'}</span>
                        {review.date && (
                            <>
                                <span className="w-1 h-1 bg-current rounded-full" />
                                <span>{review.date}</span>
                            </>
                        )}
                    </div>

                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-semibold mb-6 leading-tight text-balance">
                        {review.title || 'Recensione su Gianmi'}
                    </h1>

                    <div className="gallery-muted flex flex-col items-center gap-2 mx-auto max-w-xl">
                        {reviewAuthor(review) && (
                            <p className="font-medium text-lg italic font-serif">
                                di {reviewAuthor(review)}
                            </p>
                        )}
                        {reviewDisclosure(review.slug) && <p className="text-sm">{reviewDisclosure(review.slug)}</p>}
                        {review.source && (
                            <p className="text-sm opacity-80 uppercase tracking-wider">
                                {review.source}
                            </p>
                        )}
                    </div>
                </header>

                {review.imageUrl && (
                    <div className="gallery-mat relative mb-10 aspect-video w-full overflow-hidden">
                        <Image
                            src={review.imageUrl}
                            alt={review.seoAltText || review.title || 'Immagine della recensione'}
                            unoptimized={review.imageUrl.startsWith('/_next/image?')}
                            fill
                            className="object-contain"
                            priority
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                        />
                    </div>
                )}

                <div className="gallery-prose prose prose-lg mx-auto prose-headings:font-serif">
                    <ReactMarkdown>{review.content}</ReactMarkdown>
                </div>
            </article>
        </div>
    );
}
