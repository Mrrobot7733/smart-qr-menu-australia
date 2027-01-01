# ☁️ SmartMenu Australia — Configurazione Backend Firebase (Gratis, 3 Minuti)

Questa guida collega **in tempo reale** tutti gli smartphone dei clienti, lo schermo cucina (**Kitchen KDS**) e la cassa (**Admin**) su un database gratuito **Firebase Realtime Database** (piano **Spark**, €0/mese, server **Singapore `asia-southeast1`** velocissimo dall'Australia).

> Per il locale pilota da 5 tavoli (e fino a decine di locali), il piano gratuito di Firebase è ampiamente sufficiente.

---

## Passo 1 — Crea il Database su Firebase (2 minuti)
1. Vai su [https://console.firebase.google.com](https://console.firebase.google.com) e accedi con il tuo account Google.
2. Clicca **Create a project** (es. nome: `smartmenu-australia`). Puoi disattivare Google Analytics.
3. Nel menu a sinistra: **Build → Realtime Database → Create Database**.
4. **Scegli la regione:** **`Singapore (asia-southeast1)`** *(latenza minima verso Perth/Sydney/Melbourne)*.
5. Scegli **Start in locked mode** → **Enable**.

## Passo 2 — Pubblica le Regole di Sicurezza (30 secondi)
1. Nella schermata del database, clicca sulla scheda **Rules**.
2. Sostituisci il contenuto con quello del file [`firebase/database.rules.json`](./firebase/database.rules.json).
3. Clicca **Publish**.

## Passo 3 — Collega SmartMenu (30 secondi)
1. Torna nella scheda **Data** e copia il tuo **Database URL** in alto, ad esempio:
   ```
   https://smartmenu-australia-default-rtdb.asia-southeast1.firebasedatabase.app
   ```
2. Puoi collegarlo in **2 modi**:
   - **Test immediato dal Pannello Gestore:** apri `https://smartmenu.au/?view=admin` → **Settings → POS & Cloud** → incolla l'URL → clicca **Save & Connect** → clicca **Push Venue Menu & Tables to Cloud**.
   - **Attivazione globale permanente su tutti i telefoni dei clienti:** mandami quell'URL qui in chat (oppure incollalo nella costante `DEFAULT_FIREBASE_DB_URL` in `src/index.html`) così ogni cliente che scansiona il QR si collega **automaticamente** al cloud senza dover configurare nulla sul telefono.

---

## Nota su Cloudflare Pages
Il backend Proxy per **Square POS** è già presente in `functions/api/square/` e `workers/square-proxy/` per quando collegheremo l'account Square reale del locale.
Per la sincronizzazione live ordini/tavoli/KDS tra più telefoni, **Firebase Realtime Database** è la soluzione più semplice, veloce e senza server da mantenere.
