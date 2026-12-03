import { and, eq, gt } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import { transferChunks } from '@/db/schema';
import { requireAdminSession } from '@/lib/admin-session';
import { clearExpiredTransfers, transferCutoff } from '@/lib/admin-upload';
import { MAX_TRANSFER_SIZE, TRANSFER_ID, TRANSFER_PART_SIZE } from '@/lib/file-transfer';

function parseTransfer(request: NextRequest) {
    const id = request.nextUrl.searchParams.get('id');
    const part = request.nextUrl.searchParams.get('part');
    if (!id || !TRANSFER_ID.test(id) || part === null || !/^\d{1,4}$/.test(part)) return;
    return { id, index: Number(part) };
}

async function authenticated() {
    try { await requireAdminSession('owner'); return true; } catch { return false; }
}

export async function PUT(request: NextRequest) {
    if (!await authenticated()) return new NextResponse(null, { status: 401 });
    const transfer = parseTransfer(request);
    if (!transfer || transfer.index >= Math.ceil(MAX_TRANSFER_SIZE / TRANSFER_PART_SIZE)
        || request.headers.get('content-type') !== 'application/octet-stream') return new NextResponse(null, { status: 400 });
    const content = Buffer.from(await request.arrayBuffer());
    if (!content.length || content.length > TRANSFER_PART_SIZE) return new NextResponse(null, { status: 413 });
    if (transfer.index === 0) await clearExpiredTransfers();
    await db.insert(transferChunks).values({ ...transfer, content }).onConflictDoNothing();
    return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
    if (!await authenticated()) return new NextResponse(null, { status: 401 });
    const transfer = parseTransfer(request);
    if (!transfer) return new NextResponse(null, { status: 400 });
    const [part] = await db.select({ content: transferChunks.content }).from(transferChunks)
        .where(and(eq(transferChunks.id, transfer.id), eq(transferChunks.index, transfer.index), gt(transferChunks.createdAt, transferCutoff())));
    return part ? new NextResponse(new Uint8Array(part.content), { headers: { 'Cache-Control': 'private, no-store' } })
        : new NextResponse(null, { status: 404 });
}

export async function DELETE(request: NextRequest) {
    if (!await authenticated()) return new NextResponse(null, { status: 401 });
    const id = request.nextUrl.searchParams.get('id');
    if (!id || !TRANSFER_ID.test(id)) return new NextResponse(null, { status: 400 });
    await db.delete(transferChunks).where(eq(transferChunks.id, id));
    return new NextResponse(null, { status: 204 });
}
