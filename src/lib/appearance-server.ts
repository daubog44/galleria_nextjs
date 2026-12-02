import { getSettings } from '@/app/actions';
import { normaliseAppearance } from '@/lib/appearance';

export async function getAppearance() {
    return normaliseAppearance((await getSettings()).appearance);
}
