// Shown the moment a panel link is clicked, so the back office answers at once while the page loads.
export default function AdminLoading() {
    return (
        <div className="animate-pulse space-y-6" role="status" aria-label="Caricamento della pagina">
            <div className="h-9 w-64 rounded-md bg-gray-200 dark:bg-neutral-800" />
            <div className="space-y-3 rounded-lg bg-white p-6 shadow-sm dark:bg-neutral-800">
                {Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className="h-12 rounded-md bg-gray-100 dark:bg-neutral-700" />
                ))}
            </div>
        </div>
    );
}
