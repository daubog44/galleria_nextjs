'use client';

import { Bookmark, BookmarkCheck, Mail, MessageCircle, X } from 'lucide-react';
import Image from 'next/image';
import { useRef } from 'react';
import { useArtworkList, type ListedArtwork } from '@/lib/artwork-list';
import { artworkInquiryWhatsApp, artworkListMessage, emailDraftHref } from '@/lib/painting-commerce';

export function ListToggle({ artwork }: { artwork: ListedArtwork }) {
    const list = useArtworkList();
    const listed = list.has(artwork.id);
    const Icon = listed ? BookmarkCheck : Bookmark;
    return (
        <button type="button" className="gallery-text-link" aria-pressed={listed} onClick={() => list.toggle(artwork)}
            data-umami-event="lista-opere" data-umami-event-azione={listed ? 'rimuovi' : 'aggiungi'} data-umami-event-opera={artwork.id}>
            <Icon aria-hidden="true" size={16} /> {listed ? 'Nella tua lista' : 'Aggiungi alla lista'}
        </button>
    );
}

// Navbar entry: the shortlist, sent to Gianmi as one message.
export function ListButton({ whatsapp, email }: { whatsapp?: string; email?: string }) {
    const list = useArtworkList();
    const dialog = useRef<HTMLDialogElement>(null);
    if (!list.items.length) return null;
    const message = artworkListMessage(list.items);
    const whatsappHref = whatsapp ? artworkInquiryWhatsApp(whatsapp, message) : null;
    const emailHref = email ? emailDraftHref(email, `Richiesta per ${list.items.length} opere`, message) : null;

    return (
        <>
            <button type="button" className="gallery-icon-button artwork-list-button" onClick={() => dialog.current?.showModal()}
                aria-label={`La tua lista: ${list.items.length} ${list.items.length === 1 ? 'opera' : 'opere'}`}>
                <Bookmark aria-hidden="true" size={18} />
                <span aria-hidden="true">{list.items.length}</span>
            </button>
            <dialog ref={dialog} className="gallery-dialog artwork-list-dialog" aria-labelledby="artwork-list-title"
                onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
                <div className="artwork-list-body">
                    <div className="artwork-list-heading">
                        <h2 id="artwork-list-title">La tua lista</h2>
                        <button type="button" className="gallery-icon-button" aria-label="Chiudi" onClick={() => dialog.current?.close()}>
                            <X aria-hidden="true" size={20} />
                        </button>
                    </div>
                    <p className="artwork-list-note">Chiedi a Gianmi di tutte queste opere con un solo messaggio. La lista resta solo su questo dispositivo.</p>
                    <ul role="list">
                        {list.items.map(item => (
                            <li key={item.id}>
                                <a href={new URL(item.url).pathname} className="artwork-list-item">
                                    <span className="artwork-list-thumb">
                                        {item.image && <Image src={item.image} alt="" fill sizes="72px" quality={65} className="object-cover" />}
                                    </span>
                                    {item.title}
                                </a>
                                <button type="button" className="gallery-icon-button" aria-label={`Togli «${item.title}» dalla lista`} onClick={() => list.remove(item.id)}>
                                    <X aria-hidden="true" size={16} />
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div className="artwork-list-actions">
                        {whatsappHref && (
                            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="gallery-primary-link"
                                data-umami-event="richiesta-lista" data-umami-event-opere={list.items.length} data-umami-event-canale="whatsapp">
                                <MessageCircle aria-hidden="true" size={18} /> Chiedi a Gianmi su WhatsApp
                            </a>
                        )}
                        {emailHref && (
                            <a href={emailHref} className={whatsappHref ? 'gallery-text-link' : 'gallery-primary-link'}
                                data-umami-event="richiesta-lista" data-umami-event-opere={list.items.length} data-umami-event-canale="email">
                                <Mail aria-hidden="true" size={16} /> Scrivi via email
                            </a>
                        )}
                        <button type="button" className="gallery-text-link" onClick={() => list.clear()}>Svuota la lista</button>
                    </div>
                </div>
            </dialog>
        </>
    );
}
