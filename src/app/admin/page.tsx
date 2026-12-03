const umamiBase = process.env.NEXT_PUBLIC_UMAMI_REACHABLE_URL;
const umamiShare = process.env.NEXT_PUBLIC_UMAMI_SHARE_ID;
// Without both values the panel would load "/undefined/share/undefined": say what is missing instead.
const statsUrl = umamiBase && umamiShare ? `${umamiBase.replace(/\/$/, '')}/share/${umamiShare}` : null;

export default function AdminDashboard() {
    return (
        <div className="h-full flex flex-col">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Dashboard</h1>
            <div className="flex-1 bg-white dark:bg-neutral-800 rounded-lg shadow-sm overflow-hidden p-4">
                {statsUrl ? (
                    <>
                        <p className="mb-4 text-gray-600 dark:text-gray-400">
                            Statistiche del sito. Se non caricano,
                            <a href={statsUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline ml-1">
                                apri Umami in una nuova scheda
                            </a>.
                        </p>
                        <div className="umami-frame" style={{ height: 'calc(100vh - 204px)' }}>
                            <iframe src={statsUrl} title="Statistiche Umami" />
                        </div>
                    </>
                ) : (
                    <p className="text-gray-600 dark:text-gray-400">
                        Le statistiche non sono collegate: mancano NEXT_PUBLIC_UMAMI_REACHABLE_URL e NEXT_PUBLIC_UMAMI_SHARE_ID nelle variabili dell’ambiente.
                    </p>
                )}
            </div>
        </div>
    );
}
