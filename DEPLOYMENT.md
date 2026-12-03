# Deployment Guide

## Deploy serverless

Su Netlify la galleria usa PostgreSQL sia per i dati sia per i file pubblici in `/sitedata`. Ripristina prima i database `galleria` e `umami` su istanze separate. Dalla radice del progetto, usa la connessione diretta alla galleria per inizializzare le tabelle dei file e importare le immagini conservando i percorsi originali.

```bash
./node_modules/.bin/tsx scripts/import-sitedata.ts /percorso/del/backup/public/sitedata
```

Prima di pubblicare una build con le schede di acquisto, applica una volta la migrazione al database della galleria (usa la connessione diretta con permessi di modifica dello schema).

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/0002_artwork_acquisition.sql
```

Prima di pubblicare la gestione della rassegna, applica anche la migrazione che crea la tabella e importa le cinque fonti già pubblicate. La migrazione conserva gli articoli già inseriti o modificati.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/0003_press_entries.sql
```

Imposta le variabili del progetto in Netlify. Servono `DATABASE_URL`, `AUTH_SECRET`, `GALLERY_STORAGE=postgres`, `NEXT_PUBLIC_GALLERY_TRANSFER=1` e le variabili pubbliche del dominio e di Umami. `GALLERY_PREVIEW=1` aggiunge `noindex` e blocca il crawling durante la verifica. Umami usa un proprio progetto Netlify e un proprio `DATABASE_URL`. Imposta `APP_SECRET` e `ALLOWED_FRAME_URLS` sull'istanza Umami affinché il pannello della galleria possa incorporare la dashboard esistente.

```bash
bash scripts/deploy-serverless.sh preview
bash scripts/deploy-serverless.sh production
```

Lo script usa `NETLIFY_SITE_ID` e l'accesso della Netlify CLI. In CI legge `NETLIFY_AUTH_TOKEN` dalle variabili protette. Esegue la build in una copia temporanea, con i file della galleria serviti dal database. Prima di pubblicare sul dominio definitivo, verifica sitemap, URL delle opere, upload dall'admin e la registrazione di una visita in Umami.

Netlify pubblica i push su `main` eseguendo `bash scripts/build-serverless.sh`. Lo script esegue i test prima di avviare Next.js. GitHub Actions verifica anche le pull request con lo stesso script in modalità `check`. I due progetti Netlify mantengono configurazioni distinte per la galleria e Umami.

## Procedura storica per VPS

I passaggi seguenti documentano il precedente deploy su macchina virtuale con Ansible e GitHub Actions.

### Prerequisites

1.  **Oracle Cloud Account** (or other VPS provider).
2.  **Domain Name** pointing to your server's IP.
3.  **Docker Hub Account**.

### 1. Server Setup (Manual)

You need to manually- **Server**: A Virtual Machine (VM) on Oracle Cloud (or any other provider).
    - **OS**: Oracle Linux 9 (or compatible RHEL 9 based distro).
    - **Specs**: Minimum 1GB RAM (2GB recommended).
    - **Ports**: 80 (HTTP), 443 (HTTPS), 22 (SSH) open.
    -   **SSH Keys**: Generate a key pair and upload the **Public Key** to the instance. Save the **Private Key** securely.

2.  **Network Configuration**:
    -   Ensure the Security List / Firewall allows Ingress traffic on:
        -   **22** (SSH)
        -   **80** (HTTP)
        -   **443** (HTTPS)

3.  **Get Public IP**: Note down the Public IP address of your instance.

### 2. GitHub Secrets

Go to your GitHub Repository -> Settings -> Secrets and variables -> Actions -> New repository secret.

Add the following secrets:

#### Server Access
-   `HOST_IP`: The Public IP address of your server.
-   `SSH_KEY`: The **Private SSH Key** content (open your `.key` or `.pem` file and copy the entire content).
    -   *Note*: Ensure the key corresponds to the Public Key on the server.

#### Docker Hub
-   `DOCKER_USERNAME`: Your Docker Hub username.
-   `DOCKER_PASSWORD`: Your Docker Hub access token (or password).

#### Application Environment (`ENV_FILE_CONTENT`)
Create a secret named `ENV_FILE_CONTENT` and paste the content of your production `.env` file.
**Crucial Variables**:
-   `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
-   `NEXT_PUBLIC_SITE_URL` (e.g., `https://tuo-sito.com`)
-   `NEXT_PUBLIC_API_URL` (e.g., `https://tuo-sito.com/api`)
-   `DOMAIN_NAME` (e.g., `tuo-sito.com`) - **Required for Traefik**
-   `ACME_EMAIL` (your email for Let's Encrypt) - **Required for Traefik**
-   `UMAMI_HOST` (e.g., `tuo-sito.com`) - **Required for Umami**
-   `NEXT_PUBLIC_UMAMI_WEBSITE_ID` (UUID from Umami)

### 3. Deployment Flow

The deployment is automated via GitHub Actions:

1.  **Push to `main`**: Triggers the workflow.
2.  **Build**: Docker image is built and pushed to Docker Hub.
3.  **Ansible**:
    -   Connects to the server using `HOST_IP` and `SSH_KEY`.
    -   Installs Docker and dependencies (if missing).
    -   Configures Firewall.
    -   Clones/Updates the repository.
    -   Creates the `.env` file.
    -   Runs `./start.sh` to pull the new image and restart containers.

### 4. First Run

On the first deployment, Ansible will provision the server.
After deployment, wait a few minutes for Traefik to obtain SSL certificates.

Access your site at `https://tuo-sito.com`.

## Prezzo sul sito (migrazione 0004)

Prima di pubblicare la versione con le opzioni di prezzo, applica una volta la migrazione al database di produzione con la connessione diretta:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/0004_price_mode.sql
```

Senza la colonna `price_mode` la build non riesce e la produzione resta sulla versione precedente.

## Accessi condivisi (migrazione 0005)

La pagina «Accessi condivisi» del pannello crea link segreti che aprono il pannello, o una sola sezione, senza password. Richiede la tabella `admin_share_links`:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f drizzle/0005_admin_share_links.sql
```

Per poter condividere la sola pagina «Completa catalogo» applica anche `drizzle/0006_share_scope_catalogo.sql`.

Nel database resta solo l’hash di ogni link. Un link revocato smette di funzionare subito. Chi entra con un link non può cambiare la password, esportare o importare i dati né creare altri link.

## Backup

Ci sono tre livelli di protezione.

1. **Backup settimanale automatico.** Il workflow `.github/workflows/backup.yml` esegue `pg_dump` del database ogni lunedì alle 03:00 UTC, oppure a mano da *Actions → Backup Galleria Gianmi → Run workflow*. Il file contiene dati, immagini e l'hash della password admin, quindi viene cifrato con GPG prima di essere salvato come artifact per 90 giorni. Nel repository servono due segreti (*Settings → Secrets and variables → Actions*):
   - `BACKUP_DATABASE_URL`: la connessione diretta (non pooled) al database di produzione, meglio con un utente in sola lettura;
   - `BACKUP_PASSPHRASE`: una frase lunga, da conservare anche fuori da GitHub (senza questa i backup non si possono aprire).
2. **Ripristino su una nuova istanza.** Scarica l'artifact, crea il database di destinazione (per esempio un nuovo progetto o branch Neon) e lancia:

   ```bash
   BACKUP_PASSPHRASE='…' TARGET_DATABASE_URL='postgres://…' bash scripts/restore-backup.sh galleria-AAAA-MM-GG.dump.gpg
   ```

   Poi imposta `DATABASE_URL` del nuovo ambiente su quel database.
3. **Copia dal pannello.** *Impostazioni → Esporta contenuti* scarica uno ZIP con opere, testi, rassegna stampa, impostazioni e immagini; *Importa* lo carica in un'altra istanza della galleria. Gli account admin non sono inclusi.

Neon conserva inoltre la cronologia del database per il periodo previsto dal piano, utile per tornare indietro di poche ore o giorni dalla console.

## Traffico verso Neon e cache delle immagini

Le foto restano nella tabella `sitedata_files`, che è la fonte originale e finisce nei backup. Per non consumare il traffico di Neon:

- **Palette e anteprima sfocata** stanno nella tabella `artwork_palettes` (migrazione 0007, circa 1,5 KB per opera). Le pagine le leggono tutte con una sola query; una foto viene letta solo quando la sua palette manca, una volta, e il risultato viene salvato. Quando una foto viene sostituita o cancellata dal pannello, la sua palette viene ricalcolata.
- **Le foto servite ai visitatori** vengono lette una volta e conservate nello store Netlify Blobs `galleria-cache`, che resta tra un deploy e l'altro. Le foto delle opere hanno inoltre `Netlify-CDN-Cache-Control: durable`.
- Lo store Blobs si apre a ogni richiesta, perché il token di accesso che Netlify dà alla funzione scade. Un errore di Blobs salta solo quella lettura.

Il 2 e 3 dicembre 2026 ogni build consumava 4–6 GB: circa 200 pagine chiedevano in parallelo le palette di tutte le opere, e ognuna rileggeva le foto. Con la tabella delle palette una build legge meno di 1 MB. Il consumo ora per ora si controlla con l'API dei consumi di Neon (`NEON_API_KEY` in `.env.local`, metrica `public_network_transfer_bytes`).

In locale lo store non è disponibile e tutto viene letto dal database di sviluppo.

Per tenere basso il traffico:

- preferisci i deploy dal push su `main` alle bozze costruite in locale con `scripts/deploy-serverless.sh`, che leggono dal database di produzione;
- evita test automatici che scaricano ripetutamente tutte le immagini del sito.
