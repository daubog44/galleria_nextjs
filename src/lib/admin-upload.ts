import { and, eq, gt, lt } from 'drizzle-orm';
import { db } from '@/db';
import { transferChunks } from '@/db/schema';
import { MAX_TRANSFER_SIZE, TRANSFER_ID, TRANSFER_PART_SIZE } from './file-transfer';

export function transferCutoff() {
    return new Date(Date.now() - 3_600_000);
}

export async function clearExpiredTransfers() {
    await db.delete(transferChunks).where(lt(transferChunks.createdAt, transferCutoff()));
}

// Used after authenticating the admin action that receives the form.
export async function readAdminFile(form: FormData, field: string) {
    const file = form.get(field);
    if (file instanceof File && file.size) return file;
    const id = form.get(field + ':transfer');
    if (typeof id !== 'string' || !TRANSFER_ID.test(id)) return undefined;
    const size = Number(form.get(field + ':size'));
    const name = form.get(field + ':name');
    if (!Number.isInteger(size) || size < 1 || size > MAX_TRANSFER_SIZE || typeof name !== 'string' || !name) {
        throw new Error('Dati del caricamento non validi.');
    }
    const parts = await db.delete(transferChunks).where(and(eq(transferChunks.id, id), gt(transferChunks.createdAt, transferCutoff())))
        .returning({ index: transferChunks.index, content: transferChunks.content });
    parts.sort((left, right) => left.index - right.index);
    if (parts.length !== Math.ceil(size / TRANSFER_PART_SIZE) || parts.some(({ index, content }, position) =>
        index !== position || content.length !== Math.min(size - index * TRANSFER_PART_SIZE, TRANSFER_PART_SIZE))) {
        throw new Error('Caricamento incompleto. Seleziona il file e riprova.');
    }
    const type = form.get(field + ':type');
    return new File(parts.map(({ content }) => new Uint8Array(content)), name, { type: typeof type === 'string' ? type : '' });
}
