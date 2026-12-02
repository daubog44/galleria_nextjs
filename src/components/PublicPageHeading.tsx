import InkRule from './InkRule';

export default function PublicPageHeading({ title, subtitle }: { title: string; subtitle?: string | null }) {
    return (
        <header className="gallery-intro gallery-page-heading">
            <h1>{title}</h1>
            <InkRule className="ink-rule--heading" />
            {subtitle && <p>{subtitle}</p>}
        </header>
    );
}
