import { useSyncExternalStore } from 'react';

// What the details panel shows about a work: the carousel sends it the facts of the work on screen
// as soon as the visitor flicks to it, before that work's page has arrived.
export type ArtworkFacts = {
    title: string;
    status: string;
    statusLabel: string;
    price: { mode: string; label: string } | null;
    specs: [string, string][];
    description: string | null;
    band: string | null;
};

// One carousel per scope: the dialog, and the artwork page that may sit under it.
export type ArtworkScope = 'modal' | 'page';

const shown = new Map<ArtworkScope, ArtworkFacts>();
// The stage that last spoke for each scope: a stage that is leaving cannot clear what its successor has set.
const owners = new Map<ArtworkScope, object>();
const listeners = new Set<() => void>();

// `null`: the work on screen is the page's own; the panel shows what the page rendered.
export function showArtworkFacts(scope: ArtworkScope, facts: ArtworkFacts | null, owner: object) {
    owners.set(scope, owner);
    if ((facts ?? null) === (shown.get(scope) ?? null)) return;
    if (facts) shown.set(scope, facts);
    else shown.delete(scope);
    listeners.forEach(listener => listener());
}

// While a stage renders for the first time, before the panel next to it: no one to notify yet.
export function primeArtworkFacts(scope: ArtworkScope, facts: ArtworkFacts | null, owner: object) {
    owners.set(scope, owner);
    if (facts) shown.set(scope, facts);
    else shown.delete(scope);
}

export function releaseArtworkFacts(scope: ArtworkScope, owner: object) {
    if (owners.get(scope) !== owner) return;
    owners.delete(scope);
    if (shown.delete(scope)) listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function useShownArtworkFacts(scope: ArtworkScope) {
    return useSyncExternalStore(subscribe, () => shown.get(scope) ?? null, () => null);
}
