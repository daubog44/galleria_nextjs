// The ink cylinder that draws itself: the gallery's loading mark.
export default function InkLoader({ label, className = '' }: { label: string; className?: string }) {
    return (
        <div className={`ink-loader ${className}`} role="status">
            <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <path d="M30 34 L30 88 A30 11 0 0 0 90 88 L90 34" pathLength={1} />
                <ellipse cx="60" cy="34" rx="30" ry="11" pathLength={1} />
            </svg>
            <span>{label}</span>
        </div>
    );
}
