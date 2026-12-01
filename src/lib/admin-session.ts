import { cookies } from 'next/headers';
import { verifySessionToken } from '@/lib/auth';

export async function requireAdminSession() {
    const cookie = (await cookies()).get('admin_session')?.value;
    if (!await verifySessionToken(cookie)) {
        throw new Error('Sessione amministratore scaduta.');
    }
}
