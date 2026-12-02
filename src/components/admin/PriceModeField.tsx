import { priceMode, priceModeLabels, type PriceMode } from '@/lib/painting-commerce';

// How the price appears on the site. The amount is only published for "A partire da" and "Prezzo indicato".
export default function PriceModeField({ value, className = '' }: { value?: string | null; className?: string }) {
    return (
        <div className={className}>
            <label htmlFor="priceMode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Prezzo sul sito
            </label>
            <select id="priceMode" name="priceMode" defaultValue={priceMode(value)}
                className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4">
                {(Object.keys(priceModeLabels) as PriceMode[]).map(mode => <option key={mode} value={mode}>{priceModeLabels[mode]}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-500">L’importo compare solo con «A partire da» o «Prezzo indicato».</p>
        </div>
    );
}
