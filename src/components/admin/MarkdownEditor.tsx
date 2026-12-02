'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import 'easymde/dist/easymde.min.css';

const SimpleMDE = dynamic(() => import('react-simplemde-editor'), {
    ssr: false,
    loading: () => <div className="content-editor-loading">Caricamento dell’editor…</div>,
});

// The one content editor of the back office (biography, texts and articles):
// a Markdown toolbar with the gallery's colours, in light and dark mode.
export default function MarkdownEditor({ initialValue, name, placeholder = 'Scrivi qui il testo…', minHeight = 360, onChange }: {
    initialValue: string;
    name: string;
    placeholder?: string;
    minHeight?: number;
    onChange?: (value: string) => void;
}) {
    const [value, setValue] = useState(initialValue);
    const [options] = useState(() => ({
        spellChecker: false,
        placeholder,
        status: ['words'],
        minHeight: `${minHeight}px`,
        toolbar: ['bold', 'italic', 'heading', '|', 'quote', 'unordered-list', 'ordered-list', '|', 'link', 'image', '|', 'preview', 'side-by-side', 'fullscreen', '|', 'guide'] as const,
    }));

    return (
        <div className="content-editor">
            <SimpleMDE value={value} options={options as never} onChange={next => {
                setValue(next);
                onChange?.(next);
            }} />
            <input type="hidden" name={name} value={value} />
        </div>
    );
}
