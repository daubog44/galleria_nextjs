'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { saveCatalogueDetails } from '@/app/admin/paintings/actions';
import { artworkStatusLabels, type ArtworkStatus } from '@/lib/painting-commerce';

const order: ArtworkStatus[] = ['unconfirmed', 'available', 'commission', 'private_collection', 'sold'];
const short: Record<ArtworkStatus, string> = {
    unconfirmed: 'Da confermare',
    available: 'Disponibile',
    commission: 'Su commissione',
    private_collection: 'Collezione privata',
    sold: 'Venduto',
};

// The same status the public site shows, changed and saved in one step.
export default function StatusSelect({ id, status }: { id: number; status: ArtworkStatus }) {
    const [value, setValue] = useState(status);
    const [pending, start] = useTransition();
    return (
        <label className="admin-status" data-status={value}>
            <span className="sr-only">Stato di vendita</span>
            <select value={value} disabled={pending} title={artworkStatusLabels[value]} onChange={event => {
                const next = event.target.value as ArtworkStatus;
                const previous = value;
                setValue(next);
                const data = new FormData();
                data.set('id', String(id));
                data.set('acquisitionStatus', next);
                start(async () => {
                    const result = await saveCatalogueDetails(data);
                    if (result.ok) toast.success(`Stato: ${short[next]}`);
                    else {
                        setValue(previous);
                        toast.error(result.message);
                    }
                });
            }}>
                {order.map(key => <option key={key} value={key}>{short[key]}</option>)}
            </select>
        </label>
    );
}
