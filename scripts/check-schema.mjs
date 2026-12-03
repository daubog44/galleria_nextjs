// Stops a production build when the database misses a migration the code needs.
// Without this, data helpers that tolerate errors would publish an empty gallery.
import postgres from 'postgres';

const required = [
    ['paintings', 'price_mode', 'drizzle/0004_price_mode.sql'],
    ['settings', 'appearance', 'drizzle/0004_price_mode.sql'],
    ['admin_share_links', 'token_hash', 'drizzle/0005_admin_share_links.sql'],
    ['artwork_palettes', 'palette', 'drizzle/0007_artwork_palettes.sql'],
];

if (process.env.GALLERY_STORAGE !== 'postgres' || !process.env.DATABASE_URL) {
    console.log('Controllo dello schema saltato: nessun database PostgreSQL configurato.');
    process.exit(0);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 15 });
try {
    const columns = await sql`select table_name, column_name from information_schema.columns where table_schema = 'public'`;
    const present = new Set(columns.map(row => `${row.table_name}.${row.column_name}`));
    const missing = required.filter(([table, column]) => !present.has(`${table}.${column}`));
    if (missing.length) {
        for (const [table, column, file] of missing) console.error(`Manca la colonna ${table}.${column}: applica ${file} (vedi DEPLOYMENT.md).`);
        process.exit(1);
    }
    console.log('Schema del database aggiornato.');
} finally {
    await sql.end();
}
