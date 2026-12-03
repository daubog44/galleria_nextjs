'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Edit2, ExternalLink } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';
import { DeleteForm } from './DeleteForm';
import { deletePainting } from '@/app/admin/paintings/actions';
import { artworkStatus } from '@/lib/painting-commerce';
import { paintingDisplayTitle } from '@/lib/painting-title';
import StatusSelect from './StatusSelect';

interface Painting {
    id: number;
    title: string | null;
    description: string | null;
    price: number | null;
    width: number | null;
    height: number | null;
    imageUrl: string;
    sold: boolean | null;
    acquisitionStatus: string | null;
    seoTitle: string | null;
    year: number | null;
    medium: string | null;
    createdAt: Date | null;
    slug?: string | null;
}

export function PaintingListItem({ painting }: { painting: Painting }) {
    const [isDeleted, setIsDeleted] = useState(false);
    const title = paintingDisplayTitle(painting);
    const missing = [!(painting.width && painting.height) && 'misure', !painting.year && 'anno', !painting.medium && 'tecnica'].filter(Boolean);

    if (isDeleted) {
        return null;
    }

    return (
        <li>
            <div className="px-4 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center w-full sm:w-auto">
                    <div className="flex-shrink-0 h-16 w-16 relative">
                        <Image
                            src={painting.imageUrl}
                            alt={title}
                            fill
                            className="object-cover rounded-md"
                        />
                    </div>
                    <div className="ml-4 min-w-0 flex-1">
                        <h3 className="text-lg font-medium text-indigo-600 truncate dark:text-indigo-400">
                            {title}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 sm:truncate">
                            {painting.width && painting.height ? `${painting.width}×${painting.height} cm · ` : ''}{painting.price ? `${painting.price} €` : 'Prezzo su richiesta'}
                            {missing.length > 0 && <span className="admin-missing"> · manca: {missing.join(', ')}</span>}
                        </p>
                    </div>
                </div>
                <div className="flex min-w-0 items-center justify-end w-full sm:w-auto gap-1 sm:gap-3">
                    <StatusSelect id={painting.id} status={artworkStatus(painting)} />
                    <a
                        href={paintingPath(painting)}
                        target="_blank"
                        rel="noopener"
                        className="text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white p-2"
                        title="Vedi sul sito"
                        aria-label={`Vedi «${title}» sul sito`}
                    >
                        <ExternalLink className="w-5 h-5" aria-hidden="true" />
                    </a>
                    <Link
                        href={`/admin/paintings/${painting.id}`}
                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 p-2"
                        title="Modifica"
                    >
                        <Edit2 className="w-5 h-5" />
                    </Link>
                    <DeleteForm
                        id={painting.id}
                        action={deletePainting}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 p-2"
                        onOptimisticDelete={() => setIsDeleted(true)}
                        onDeleteError={() => {
                            setIsDeleted(false);
                            alert("Errore durante l'eliminazione. L'elemento è stato ripristinato.");
                        }}
                    />
                </div>
            </div>
        </li>
    );
}
