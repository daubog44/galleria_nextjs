'use client';

import { useState } from 'react';
import CatalogueRow, { type CatalogueItem } from './CatalogueRow';

// Saving a row refreshes the page, which sorts the works by missing data again, and a filter such as
// "Senza misure" may no longer include the work just completed. The list keeps the works and the order
// it opened with, so a saved row stays where it is with its confirmation, until the search or filter changes.
export default function CatalogueList({ items }: { items: CatalogueItem[] }) {
    const [order] = useState(() => items.map(item => item.id));
    const [seen, setSeen] = useState(() => new Map(items.map(item => [item.id, item])));
    const [previous, setPrevious] = useState(items);
    // New data from the server updates the rows it still has; the others keep their last values.
    if (items !== previous) {
        setPrevious(items);
        setSeen(new Map([...seen, ...items.map(item => [item.id, item] as const)]));
    }
    const ids = [...order, ...items.map(item => item.id).filter(id => !order.includes(id))];
    return (
        <ul className="catalogue-list">
            {ids.map(id => seen.get(id)).filter(item => item !== undefined).map(item => <CatalogueRow key={item.id} item={item} />)}
        </ul>
    );
}
