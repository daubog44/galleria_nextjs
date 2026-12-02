'use client';

import { useSyncExternalStore } from 'react';

// The visitor's own shortlist of artworks, kept only in this browser.
export type ListedArtwork = { id: number; title: string; url: string; image?: string };

const key = 'gianmi-lista';
const event = 'gianmi-lista-change';
let cache: { raw: string | null; items: ListedArtwork[] } = { raw: null, items: [] };
const empty: ListedArtwork[] = [];

function read(): ListedArtwork[] {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(key);
    } catch {
        return empty;
    }
    if (raw === cache.raw) return cache.items;
    let items: ListedArtwork[] = [];
    try {
        const parsed = JSON.parse(raw || '[]');
        if (Array.isArray(parsed)) items = parsed.filter(item => item && typeof item.id === 'number' && typeof item.title === 'string' && typeof item.url === 'string');
    } catch {
        items = [];
    }
    cache = { raw, items };
    return items;
}

function write(items: ListedArtwork[]) {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch {
        return;
    }
    window.dispatchEvent(new Event(event));
}

function subscribe(callback: () => void) {
    window.addEventListener(event, callback);
    window.addEventListener('storage', callback);
    return () => {
        window.removeEventListener(event, callback);
        window.removeEventListener('storage', callback);
    };
}

export function useArtworkList() {
    const items = useSyncExternalStore(subscribe, read, () => empty);
    return {
        items,
        has: (id: number) => items.some(item => item.id === id),
        toggle: (artwork: ListedArtwork) => write(items.some(item => item.id === artwork.id)
            ? items.filter(item => item.id !== artwork.id)
            : [...items, artwork].slice(-12)),
        remove: (id: number) => write(items.filter(item => item.id !== id)),
        clear: () => write([]),
    };
}
