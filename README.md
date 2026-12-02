# Galleria Gianmi

Galleria online dei dipinti di Gianmario Ferrari. Il sito pubblico e il back office usano Next.js 16, React 19, Tailwind CSS 4 e PostgreSQL con Drizzle.

## Sviluppo locale

Usa Node.js 24 come in CI. Configura `.env.local` con i nomi descritti in [`.env.example`](./.env.example) e una connessione a un database di sviluppo con opere e immagini di prova.

```bash
npm ci
npm run dev
```

Per eseguire i controlli usati dalla CI, usa `bash scripts/build-serverless.sh check`. Il flusso Docker locale resta disponibile con `./start_local.sh`.

## Produzione

Netlify pubblica [galleriagianmi.it](https://galleriagianmi.it/) da `main` usando `scripts/build-serverless.sh`. Neon conserva i dati e i file pubblici della galleria, incluse le immagini. Umami usa un progetto Netlify e una connessione PostgreSQL separati.

Vedi la [guida al deploy](./DEPLOYMENT.md) e il [passaggio a Claude Code per il lavoro sulla UI](./docs/claude-ui-handoff.md).
