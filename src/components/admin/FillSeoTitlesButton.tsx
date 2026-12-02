'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { fillMissingSeoTitles } from '@/app/admin/paintings/actions';

export default function FillSeoTitlesButton({ missing }: { missing: number }) {
    const [pending, start] = useTransition();
    const router = useRouter();
    if (!missing) return null;
    return (
        <button type="button" className="catalogue-action" disabled={pending} onClick={() => start(async () => {
            const result = await fillMissingSeoTitles();
            if (result.ok) toast.success(result.message);
            else toast.error(result.message);
            router.refresh();
        })}>
            {pending ? 'Compilo…' : `Compila i meta titoli mancanti (${missing})`}
        </button>
    );
}
