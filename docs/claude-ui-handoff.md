# Passaggio di Galleria Gianmi a Claude Code

## Da dove partire

Sul Mac già configurato, apri la cartella della galleria in Claude Code.

```bash
cd ~/Desktop/dev/galleria_nextjs
claude
```

In un nuovo ambiente, clona il repo pubblico [`daubog44/galleria_nextjs`](https://github.com/daubog44/galleria_nextjs). Parti da `main` e usa un branch dedicato per la UI. Accedi a GitHub con il tuo account per pubblicare il branch e aprire la pull request. La pull request mostra il diff e può generare una Deploy Preview. Il merge in `main` attiva il deploy di produzione di Netlify.

## Servizi del progetto

| Servizio | Funzione nel progetto | Accesso per il lavoro sulla UI |
|---|---|---|
| GitHub | Repo, branch, pull request e test automatici | Accesso al repo dal tuo account GitHub |
| Netlify | Progetto `galleria-gianmi`, build Next.js e dominio pubblico | Account Netlify, progetto esistente e Deploy Preview |
| Neon | PostgreSQL per il catalogo, il back office e i file pubblici in `/sitedata` | Database di sviluppo con opere e immagini di prova |
| Umami | Progetto Netlify `galleria-gianmi-umami`, con il proprio database PostgreSQL su Neon | Il sito usa l’URL pubblico dello script e l’ID del sito; il database analytics non serve per testare la UI |
| Cloudflare | DNS del dominio | L’accesso serve per modifiche al dominio |
| Google Search Console | Dati di indicizzazione, query e impressioni | La proprietà `galleriagianmi.it` si consulta con il proprio account Google |

[Sito pubblico](https://galleriagianmi.it/) · [Progetto Netlify](https://app.netlify.com/projects/galleria-gianmi) · [Umami](https://analytics.galleriagianmi.it/) · [Console Neon](https://console.neon.tech/) · [Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Agalleriagianmi.it)

## Avvio e anteprima

Usa Node.js 24. Per riprodurre la galleria e il back office, usa una copia di sviluppo con dati pubblicabili e le relative immagini. Il repo esclude le foto delle opere, che l’app legge dalla tabella dei file quando `GALLERY_STORAGE=postgres`.

Imposta in `.env.local` la `DATABASE_URL` della copia di sviluppo, `GALLERY_STORAGE=postgres`, un `AUTH_SECRET` dedicato al test e `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. L’accesso al back office richiede un account amministratore sul database di test. `GEMINI_API` serve solo per provare la generazione assistita dei contenuti. Le variabili `NEXT_PUBLIC_UMAMI_SCRIPT_URL` e `NEXT_PUBLIC_UMAMI_WEBSITE_ID` si possono omettere per evitare che i test locali entrino nelle statistiche pubbliche. Il progetto elenca i nomi delle variabili in [`.env.example`](../.env.example).

```bash
npm ci
npm run dev
bash scripts/build-serverless.sh check
```

Se usi la Deploy Preview, configura la connessione di test nel contesto **Deploy Previews** di Netlify e imposta `GALLERY_PREVIEW=1` in quel contesto. Verifica che il catalogo e le foto funzionino e che la preview emetta `X-Robots-Tag: noindex, nofollow`. I valori di produzione restano nel rispettivo progetto e contesto Netlify. I valori per Claude non vanno incollati nel prompt, nelle issue o nei commit.

I push su `main` eseguono [`scripts/build-serverless.sh`](../scripts/build-serverless.sh) su Netlify. GitHub Actions esegue lo stesso script in modalità `check`. [`scripts/deploy-serverless.sh`](../scripts/deploy-serverless.sh) è lo script per il rilascio manuale e costruisce con il contesto `production` anche in modalità `preview`. Per rivedere la UI usa l’ambiente locale o la Deploy Preview della pull request.

[Guida Netlify alle Deploy Preview](https://docs.netlify.com/deploy/deploy-types/deploy-previews/) · [Configurazione e ripristino](../DEPLOYMENT.md)

## MCP facoltativi per Claude Code

Per lavorare su codice e preview bastano repo e ambiente di test. Aggiungi i connettori dal terminale nella cartella del progetto solo se servono per consultare i servizi. Apri `/mcp` in Claude Code per completare l’autorizzazione nel browser.

```bash
claude mcp add --transport http --scope local netlify https://mcp.netlify.com/mcp
claude mcp add --transport http --scope local neon 'https://mcp.neon.tech/mcp?readonly=true&secrets=none&projectId=PROGETTO_DI_TEST'
claude mcp list
```

Sostituisci `PROGETTO_DI_TEST` con l’ID del progetto Neon di sviluppo. L’MCP Neon consente a Claude di leggere schema e dati di test, mentre l’app usa la propria connessione in `.env.local`. Se ti serve anche la CLI Netlify su un altro computer, accedi con `netlify login` e usa `netlify link` per selezionare il progetto esistente `galleria-gianmi`.

[MCP in Claude Code](https://code.claude.com/docs/en/mcp) · [Netlify per Claude Code](https://docs.netlify.com/build/build-with-ai/agent-setup-guides/set-up-claude-code-for-netlify/) · [Permessi del MCP Neon](https://neon.com/docs/ai/neon-mcp-server#access-control)

## Skill

Nel checkout di questo Mac, Claude Code trova `seo-audit`, `ai-seo`, `schema`, `netlify-config`, `netlify-deploy`, `netlify-frameworks`, `neon` e `neon-postgres` in `.claude/skills`. I collegamenti locali puntano alle skill già installate in `.agents/skills`. In un altro checkout, installa le skill SEO dal repository Marketing Skills indicando `--agent claude-code`.

```bash
npx skills add coreyhaines31/marketingskills --skill seo-audit ai-seo schema --agent claude-code
```

[Marketing Skills](https://github.com/coreyhaines31/marketingskills) · [Percorsi delle skill in Claude Code](https://code.claude.com/docs/en/skills)

## Prompt da incollare

> Lavora sul repo Galleria Gianmi. Leggi `README.md` e `docs/claude-ui-handoff.md`. Apri il sito pubblico come riferimento e usa la preview per rifinire la UI su un branch dedicato. Parti da galleria, scheda opera, acquisto e rassegna stampa. Controlla mobile e desktop, tema chiaro e scuro, navigazione da tastiera e spaziatura dei popup. Quando carichi altre opere, mantieni il punto di lettura. Nella vista 3D mantieni i controlli sopra la scena e leggi le misure dal back office. Verifica che i messaggi di contatto identifichino l’opera aperta. Conserva URL canonici, sitemap, immagini principali, velocità di caricamento e integrazione Umami. Esegui `bash scripts/build-serverless.sh check` e mostrami la preview. Il merge e il deploy di produzione richiedono la mia approvazione.

I componenti di riferimento sono [`Gallery.tsx`](../src/components/Gallery.tsx), [`GalleryWall.tsx`](../src/components/GalleryWall.tsx), [`PaintingDetail.tsx`](../src/components/PaintingDetail.tsx), [`ArtworkStage.tsx`](../src/components/ArtworkStage.tsx), [`PressCollection.tsx`](../src/components/PressCollection.tsx) e [`globals.css`](../src/app/globals.css).
