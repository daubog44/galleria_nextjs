'use client';

import type { ReactNode } from 'react';
import { useShownArtworkFacts, type ArtworkFacts, type ArtworkScope } from '@/lib/shown-artwork';

// The details panel. Title, status, price, measurements and description follow the work on screen at once;
// the rest (contact form, links) belongs to the page and fades back until that work's page arrives.
export function ArtworkDetails({ scope, children }: { scope: ArtworkScope; children: ReactNode }) {
    const shown = useShownArtworkFacts(scope);
    return <div className="artwork-details" data-stale={shown ? '' : undefined}>{children}</div>;
}

export function ArtworkFactsHead({ scope, own, heading, headingId }: {
    scope: ArtworkScope;
    own: ArtworkFacts;
    heading: 'h1' | 'h2';
    headingId?: string;
}) {
    const facts = useShownArtworkFacts(scope) ?? own;
    const Heading = heading;
    return (
        <>
            <Heading className="artwork-title artwork-live" id={headingId}>{facts.title}</Heading>
            {facts.band && <span className="artwork-band artwork-live" aria-hidden="true" style={{ background: facts.band }} />}
            <div className="artwork-status-row artwork-live">
                <p className="artwork-status" data-status={facts.status}>{facts.statusLabel}</p>
                {facts.price && <p className="artwork-price" data-mode={facts.price.mode}>{facts.price.label}</p>}
            </div>
            {facts.specs.length > 0 && (
                <dl className="artwork-specs artwork-live">
                    {facts.specs.map(([label, value]) => (
                        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                </dl>
            )}
        </>
    );
}

export function ArtworkFactsDescription({ scope, own }: { scope: ArtworkScope; own: ArtworkFacts }) {
    const facts = useShownArtworkFacts(scope) ?? own;
    return facts.description ? <p className="artwork-description artwork-live">{facts.description}</p> : null;
}
