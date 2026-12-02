# Galleria Gianmi

Il repository è `daubog44/galleria_nextjs` e il sito è https://galleriagianmi.it. L’app usa Next.js App Router, React, PostgreSQL su Neon e Netlify. I file pubblici della galleria sono serviti dal database tramite `/sitedata`. Umami ha un progetto Netlify e un database Neon separati. Cloudflare gestisce il DNS.

## Avvio e consegne

- Usa Node 24, la stessa versione della build Netlify. Esegui `npm ci`, `npm run dev` e `bash scripts/build-serverless.sh check`. Verifica anche TypeScript con `npm exec -- tsc --noEmit`.
- Configura `.env.local` a partire dai nomi in [.env.example](.env.example). Per le prove usa una connessione Neon dedicata allo sviluppo, `GALLERY_STORAGE=postgres` e un `AUTH_SECRET` locale. Usa `GALLERY_PREVIEW=1` nelle anteprime di verifica.
- Apri un branch e una PR per le modifiche. I push su `main` avviano il deploy di produzione su Netlify. Per le migrazioni e il ripristino leggi [DEPLOYMENT.md](DEPLOYMENT.md).
- Verifica pagine, immagini e backoffice su mobile e desktop, nei temi chiaro e scuro. Conserva gli URL pubblici, i canonical e la sitemap. Rispetta l’identità della galleria e usa le foto originali delle opere.

## Accessi per attività

| Attività | Accesso da collegare |
|---|---|
| Codice e PR | Checkout locale con GitHub autenticato, oppure GitHub App di Claude Code autorizzata per il solo repository della galleria |
| Build e anteprime | Progetto Netlify della galleria, tramite l’integrazione Git o una sessione Netlify CLI locale. Variabili di anteprima configurate nel progetto |
| Database e immagini | Branch Neon di sviluppo con stringa di connessione configurata nell’ambiente. La connessione diretta con permessi di schema serve per applicare le migrazioni |
| Backoffice | Accesso all’admin dell’ambiente di prova, con credenziali specifiche di quell’ambiente |
| Ranking e conversioni | Proprietà del dominio su Google Search Console e accesso al sito Galleria Gianmi in Umami, se l’attività riguarda le metriche |
| DNS | Accesso alla sola zona `galleriagianmi.it` su Cloudflare, quando l’attività richiede modifiche DNS |

Configura password, token e stringhe di connessione nel gestore dei segreti del relativo servizio o nell’ambiente locale ignorato da Git. In Claude Code web usa le variabili dell’ambiente di esecuzione per eventuali credenziali di sviluppo.

## Rassegna e vendite

- `/stile#rassegna-stampa` e `/admin/press` condividono la tabella `press_entries`. Le bozze restano nel pannello. La biografia e il PDF usano le sole fonti pubblicate.
- `/acquista-quadri` e `/opera/[slug]` portano alla trattativa diretta. Usa disponibilità, misure e tecnica confermate dall’artista. Il prezzo resta riservato, salvo quando il back office sceglie per la singola opera «A partire da» o «Prezzo indicato». L’email pubblica proviene dalle impostazioni.
