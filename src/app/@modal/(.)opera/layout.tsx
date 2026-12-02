import type { ReactNode } from 'react';
import Modal from '@/components/Modal';

// The dialog lives in this layout, so moving between artworks swaps only its content:
// the window stays open instead of closing and reopening at every step.
export default function ArtworkDialogLayout({ children }: { children: ReactNode }) {
    return <Modal kind="artwork" labelledBy="artwork-dialog-title">{children}</Modal>;
}
