import { db } from '@/db';
import { externalLinks } from '@/db/schema';
import { getSettings } from '@/app/actions';
import { publicContactEmail } from '@/lib/seo';
import FooterClient from './FooterClient';

export default async function Footer() {
    const [setting, links] = await Promise.all([
        getSettings(), db.select().from(externalLinks).orderBy(externalLinks.order),
    ]);

    return <FooterClient settings={{ ...setting, email: publicContactEmail(setting.email) }} links={links} />;
}
