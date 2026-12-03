'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';
import { saveCatalogueDetails } from '@/app/admin/paintings/actions';
import { artworkStatus, priceMode, priceModeLabels, type ArtworkStatus, type PriceMode } from '@/lib/painting-commerce';

export type CatalogueItem = {
    id: number; title: string; imageUrl: string; width: number | null; height: number | null;
    year: number | null; medium: string | null; support: string | null; sold: boolean | null; acquisitionStatus: string | null;
    price: number | null; priceMode: string | null; href: string;
};

const statuses: [ArtworkStatus, string][] = [
    ['unconfirmed', 'Da confermare'], ['available', 'Disponibile'], ['commission', 'Su commissione'],
    ['private_collection', 'Collezione privata'], ['sold', 'Venduto'],
];

// One artwork, its essential facts, one Save: made for filling the catalogue quickly, even on a phone.
export default function CatalogueRow({ item }: { item: CatalogueItem }) {
    const [state, action, pending] = useActionState(async (_: unknown, data: FormData) => saveCatalogueDetails(data), null);
    return (
        <li className="catalogue-row">
            <Link href={`/admin/paintings/${item.id}`} className="catalogue-thumb" title="Scheda completa">
                <Image src={item.imageUrl} alt="" fill sizes="80px" quality={65} className="object-cover" />
            </Link>
            <form action={action} className="catalogue-form">
                <input type="hidden" name="id" value={item.id} />
                <p className="catalogue-title">{item.title}</p>
                <label>Base cm<input name="width" inputMode="decimal" defaultValue={item.width ?? ''} placeholder="es. 50" /></label>
                <label>Altezza cm<input name="height" inputMode="decimal" defaultValue={item.height ?? ''} placeholder="es. 70" /></label>
                <label>Anno<input name="year" inputMode="numeric" defaultValue={item.year ?? ''} placeholder="es. 2019" /></label>
                <label className="catalogue-wide">Tecnica<input name="medium" defaultValue={item.medium ?? ''} placeholder="es. olio" list="catalogue-media" /></label>
                <label className="catalogue-wide">Supporto<input name="support" defaultValue={item.support ?? ''} placeholder="es. tela" list="catalogue-supports" /></label>
                <label className="catalogue-wide">Stato
                    <select name="acquisitionStatus" defaultValue={artworkStatus(item)}>
                        {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                <label>Prezzo €<input name="price" inputMode="decimal" defaultValue={item.price ?? ''} placeholder="es. 450" /></label>
                <label className="catalogue-wide">Prezzo sul sito
                    <select name="priceMode" defaultValue={priceMode(item.priceMode)}>
                        {(Object.keys(priceModeLabels) as PriceMode[]).map(mode => <option key={mode} value={mode}>{priceModeLabels[mode]}</option>)}
                    </select>
                </label>
                <div className="catalogue-save">
                    <button type="submit" disabled={pending}>{pending ? 'Salvo…' : 'Salva'}</button>
                    {state && <span role="status" data-ok={state.ok}>{state.message}</span>}
                    {state?.ok && <a href={item.href} target="_blank" rel="noopener" className="catalogue-view">Vedi sul sito</a>}
                </div>
            </form>
        </li>
    );
}
