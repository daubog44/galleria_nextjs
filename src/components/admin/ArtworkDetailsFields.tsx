import { artworkStatus, artworkStatusLabels } from '@/lib/painting-commerce';

const fieldClass = 'block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white';
const labelClass = 'block space-y-2 text-sm font-medium';

export default function ArtworkDetailsFields({ painting }: {
    painting?: { sold: boolean | null; acquisitionStatus: string | null; year: number | null; medium: string | null; support: string | null };
}) {
    return (
        <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4 dark:border-neutral-700">
            <legend className="px-2 text-sm font-semibold">Scheda tecnica e disponibilità</legend>
            <label className={labelClass}>
                <span>Stato pubblico</span>
                <select name="acquisitionStatus" defaultValue={artworkStatus(painting || {})} className={fieldClass}>
                    {Object.entries(artworkStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
                <label className={labelClass}>
                    <span>Anno</span>
                    <input type="number" name="year" min="1000" max={new Date().getFullYear()} defaultValue={painting?.year ?? ''} className={fieldClass} />
                </label>
                <label className={labelClass}>
                    <span>Tecnica</span>
                    <input name="medium" maxLength={90} placeholder="Olio" defaultValue={painting?.medium || ''} className={fieldClass} />
                </label>
                <label className={labelClass}>
                    <span>Supporto</span>
                    <input name="support" maxLength={90} placeholder="Tela" defaultValue={painting?.support || ''} className={fieldClass} />
                </label>
            </div>
        </fieldset>
    );
}
