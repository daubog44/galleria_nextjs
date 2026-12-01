import { MAX_TRANSFER_SIZE, TRANSFER_PART_SIZE } from './file-transfer';

export async function stageAdminFile(form: FormData, field: string) {
    if (process.env.NEXT_PUBLIC_GALLERY_TRANSFER !== '1') return;
    const file = form.get(field);
    if (!(file instanceof File) || file.size <= TRANSFER_PART_SIZE) return;
    if (file.size > MAX_TRANSFER_SIZE) throw new Error('Carica un file di massimo 50 MB.');
    const id = crypto.randomUUID();
    for (let offset = 0; offset < file.size; offset += TRANSFER_PART_SIZE) {
        const index = offset / TRANSFER_PART_SIZE;
        const response = await fetch(`/api/admin/transfers?id=${id}&part=${index}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' },
            body: file.slice(offset, offset + TRANSFER_PART_SIZE),
        });
        if (!response.ok) throw new Error('Impossibile completare il caricamento del file.');
    }
    form.delete(field);
    form.set(field + ':transfer', id);
    form.set(field + ':size', String(file.size));
    form.set(field + ':name', file.name);
    form.set(field + ':type', file.type);
}
