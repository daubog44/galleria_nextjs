// Health check for the API catalog. It answers from the function without touching the database,
// so monitors never spend Neon traffic.
export const dynamic = 'force-dynamic';

export function GET() {
    return Response.json({ status: 'pass' }, { headers: { 'Content-Type': 'application/health+json', 'Cache-Control': 'no-store' } });
}
