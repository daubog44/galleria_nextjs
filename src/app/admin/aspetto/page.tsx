import { requireAdminSession } from '@/lib/admin-session';
import { getAppearance } from '@/lib/appearance-server';
import AppearanceForm from './AppearanceForm';

export const dynamic = 'force-dynamic';

export default async function AppearancePage() {
    await requireAdminSession('aspetto');
    const appearance = await getAppearance();
    return (
        <div className="appearance-page">
            <h1>Aspetto del sito</h1>
            <p>Scegli colori, layout della galleria ed effetti. Le modifiche si vedono sul sito appena salvi.</p>
            <AppearanceForm appearance={appearance} />
        </div>
    );
}
