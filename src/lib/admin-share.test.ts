import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createShareCookie, pathAllowed, readShareCookie } from './admin-share';

beforeEach(() => vi.stubEnv('AUTH_SECRET', 'test-secret'));
afterEach(() => vi.unstubAllEnvs());

const id = '11111111-2222-3333-4444-555555555555';

it('signs the cookie and refuses a tampered scope or an expired one', async () => {
    const { value } = await createShareCookie(id, 'paintings', new Date(Date.now() + 3_600_000));
    expect(await readShareCookie(value)).toMatchObject({ linkId: id, scope: 'paintings' });
    expect(await readShareCookie(value.replace('.paintings.', '.all.'))).toBeNull();
    const old = await createShareCookie(id, 'paintings', new Date(Date.now() - 1000));
    expect(await readShareCookie(old.value)).toBeNull();
});

it('keeps each link inside its section and away from owner pages', () => {
    expect(pathAllowed('paintings', '/admin/paintings/12')).toBe(true);
    expect(pathAllowed('paintings', '/admin/settings')).toBe(false);
    expect(pathAllowed('paintings', '/admin/paintingsx')).toBe(false);
    expect(pathAllowed('all', '/admin/press')).toBe(true);
    expect(pathAllowed('all', '/admin/condivisione')).toBe(false);
    expect(pathAllowed('catalogo', '/admin/paintings/catalogo')).toBe(true);
    expect(pathAllowed('catalogo', '/admin/paintings/12')).toBe(false);
});
