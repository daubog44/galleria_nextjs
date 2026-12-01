import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingPath } from '@/lib/public-paths';
import type { PublishedPressEntry } from '@/lib/press-sources';

function Source({ entry }: { entry: PublishedPressEntry }) {
    return <p className="press-source">{entry.publication}{entry.year && <span> · {entry.year}</span>}</p>;
}

export default function PressCollection({ entries }: { entries: PublishedPressEntry[] }) {
    const [lead, ...archive] = entries;
    if (!lead) return null;

    return (
        <section id="rassegna-stampa" className="press-section" aria-labelledby="press-title">
            <h2 id="press-title" className="press-section-title">Rassegna stampa</h2>
            <article className="press-lead">
                <div className="press-lead-copy">
                    <h3>{lead.title}</h3>
                    <Source entry={lead} />
                    <p className="press-description">{lead.description}</p>
                    <a href={lead.url} className="gallery-text-link press-read">
                        Leggi su {lead.publication} <ArrowUpRight aria-hidden="true" size={17} />
                    </a>
                </div>
                {lead.artwork && (
                    <figure className="press-artwork">
                        <div className="press-artwork-image">
                            <Image
                                src={lead.artwork.imageUrl}
                                alt={lead.artwork.seoAltText || paintingDisplayTitle(lead.artwork)}
                                fill sizes="(max-width: 760px) 96vw, 48vw"
                                className="object-contain"
                            />
                        </div>
                        <figcaption>
                            Dalla galleria <Link href={paintingPath(lead.artwork)} className="gallery-text-link">
                                {paintingDisplayTitle(lead.artwork)} <ArrowUpRight aria-hidden="true" size={14} />
                            </Link>
                        </figcaption>
                    </figure>
                )}
            </article>
            {archive.length > 0 && (
                <div className="press-archive">
                    <div className="press-archive-heading">
                        <h3>Altri articoli</h3>
                        <Link className="gallery-text-link" href="/catalogo.pdf" prefetch={false}>
                            Scarica il press kit <ArrowUpRight aria-hidden="true" size={16} />
                        </Link>
                    </div>
                    <ul>
                        {archive.map(entry => (
                            <li key={entry.id}>
                                <article>
                                    <Source entry={entry} />
                                    <h4><a href={entry.url}>{entry.title}{'\u00a0'}<ArrowUpRight aria-hidden="true" size={16} /></a></h4>
                                    <p className="press-description">{entry.description}</p>
                                </article>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
