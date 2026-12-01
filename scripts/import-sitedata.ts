import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import postgres from 'postgres';

async function* directoryFiles(root: string, directory = ''): AsyncGenerator<string> {
    const entries = await readdir(path.join(root, directory), { withFileTypes: true });
    for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const key = directory ? `${directory}/${entry.name}` : entry.name;
        if (entry.isDirectory()) yield* directoryFiles(root, key);
        if (entry.isFile()) yield key;
    }
}

async function main() {
    const directory = process.argv[2];
    if (!directory || !process.env.DATABASE_URL) throw new Error('Specifica la cartella sitedata e DATABASE_URL.');
    const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
    try {
        const migration = await readFile('drizzle/0001_sitedata_files.sql', 'utf8');
        await sql.unsafe(migration);
        const expected = new Map<string, string>();
        await sql.begin(async tx => {
            for await (const key of directoryFiles(directory)) {
                const content = await readFile(path.join(directory, key));
                await tx`INSERT INTO sitedata_files (key, content) VALUES (${key}, ${content})
                    ON CONFLICT (key) DO UPDATE SET content = excluded.content`;
                expected.set(key, createHash('sha256').update(content).digest('hex'));
            }
            if (!expected.size) throw new Error('La cartella sitedata è vuota.');
            const files = await tx<{ key: string, hash: string }[]>`SELECT key, encode(sha256(content), 'hex') AS hash FROM sitedata_files`;
            if (files.filter(({ key, hash }) => expected.get(key) === hash).length !== expected.size) {
                throw new Error('La verifica SHA-256 dei file importati non è riuscita.');
            }
        });
        console.log(`${expected.size} file importati con SHA-256 verificato.`);
    } finally {
        await sql.end();
    }
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : 'Importazione fallita.');
    process.exitCode = 1;
});
