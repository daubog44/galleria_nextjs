import { JsonLdScript } from 'next-seo';

export function JsonLd({ data }: { data: { '@type': string; [key: string]: unknown } }) {
    const script = JsonLdScript({ data, scriptKey: `schema-${data['@type']}` });
    if (!script) return null;

    const { dangerouslySetInnerHTML, ...props } = script.props;
    return <script {...props} dangerouslySetInnerHTML={{
        __html: dangerouslySetInnerHTML.__html.replace(/</g, '\\u003c'),
    }} />;
}
