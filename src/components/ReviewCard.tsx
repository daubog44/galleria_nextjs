'use client';

import { useState } from 'react';
import { ArrowUpRight, Maximize } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import MarkdownViewer from '@/components/MarkdownViewer';
import { reviewPath } from '@/lib/public-paths';
import Modal from './Modal';
import { reviewAuthor, reviewDisclosure } from '@/lib/review-notes';

export interface ReviewData {
    id: number;
    title: string | null;
    author: string | null;
    content: string;
    source: string | null;
    date: string | null;
    type: string | null;
    imageUrl: string | null;
    slug: string | null;
}

function ReviewCredit({ review }: { review: ReviewData }) {
    return (
        <footer className="gallery-rule mt-5 border-t pt-4 text-sm">
            <p className="font-semibold">{reviewAuthor(review) || 'Anonimo'}</p>
            {review.source && <p className="gallery-muted mt-1">{review.source}</p>}
            {reviewDisclosure(review.slug) && <p className="gallery-muted mt-1 italic">{reviewDisclosure(review.slug)}</p>}
        </footer>
    );
}

export default function ReviewCard({ review }: { review: ReviewData }) {
    const [isOpen, setIsOpen] = useState(false);
    const isLong = review.content.length > 300;
    const type = review.type === 'article' ? 'Articolo' : review.type === 'post' ? 'Post' : 'Recensione';
    const title = review.title || type;

    return (
        <>
            <article className="gallery-review mb-6 break-inside-avoid p-5 md:mb-8 md:p-7">
                <div className="gallery-muted mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>{type}</span>
                    {review.date && <span>{review.date}</span>}
                </div>

                <h3 className="mb-4 text-balance font-serif text-3xl font-semibold leading-none">
                    {review.slug ? (
                        <Link className="hover:underline" href={reviewPath(review.slug)}>{title}</Link>
                    ) : title}
                </h3>

                {review.imageUrl && (
                    <button
                        type="button"
                        className="gallery-mat relative mb-4 block aspect-[4/3] w-full cursor-pointer"
                        aria-label={`Ingrandisci l’immagine di ${title}`}
                        onClick={() => setIsOpen(true)}
                    >
                        <Image
                            src={review.imageUrl}
                            alt={title}
                            unoptimized={review.imageUrl.startsWith('/_next/image?')}
                            fill
                            sizes="(max-width: 767px) 90vw, 35vw"
                            className="object-contain"
                        />
                    </button>
                )}

                <div className={isLong ? 'relative max-h-40 overflow-hidden' : undefined}>
                    <MarkdownViewer className="prose-sm" content={review.content} />
                    {isLong && <div aria-hidden="true" className="gallery-review-fade pointer-events-none absolute inset-x-0 bottom-0 h-12" />}
                </div>

                {isLong && (
                    <button type="button" onClick={() => setIsOpen(true)} className="gallery-text-link mt-2">
                        Leggi tutto <Maximize aria-hidden="true" size={14} />
                    </button>
                )}
                <ReviewCredit review={review} />
            </article>

            {isOpen && (
                <Modal label={title} onDismiss={() => setIsOpen(false)}>
                    {review.imageUrl && (
                        <div className="gallery-mat relative h-[min(42dvh,23rem)]">
                            <Image
                                src={review.imageUrl}
                                alt={title}
                                unoptimized={review.imageUrl.startsWith('/_next/image?')}
                                fill
                                sizes="(max-width: 768px) 100vw, 48rem"
                                className="object-contain"
                            />
                        </div>
                    )}
                    <article className="p-5 sm:p-8">
                        <h2 className="text-balance font-serif text-4xl font-semibold leading-tight">{title}</h2>
                        <p className="gallery-muted my-3 text-sm">{[type, review.date].filter(Boolean).join(' · ')}</p>
                        <MarkdownViewer content={review.content} />
                        <ReviewCredit review={review} />
                        {review.slug && (
                            <Link href={reviewPath(review.slug)} onClick={() => setIsOpen(false)} className="gallery-text-link mt-2">
                                Apri la pagina <ArrowUpRight aria-hidden="true" size={16} />
                            </Link>
                        )}
                    </article>
                </Modal>
            )}
        </>
    );
}
