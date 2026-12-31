IMPERIUM 3.3.1 PER macOS · Apple Silicon e Intel

1. Estrai tutta la ZIP in una cartella locale e mantieni i file insieme.
   È un pacchetto di script per Terminale, non un’app firmata o notarizzata.
   00-Verifica.command mostra le dipendenze disponibili.
2. Avvia 01-Installa.command. Richiede Node.js 24 o successivo e Google Chrome
   in /Applications. Se hai Homebrew può installare i componenti mancanti
   con conferma. In alternativa usa https://nodejs.org/ e https://www.google.com/chrome/
   Installa Playwright dal lockfile ed esegue un test offline.
3. Apri Apri-Alatin.command. Scegli un profilo ed entra in Alatin.
   I tre profili hanno cartelle separate in ~/Library/Application Support/Imperium.
   Per spegnere il pannello usa il pulsante di spegnimento nel browser.

Imperium 3.3.1 · Novità e aggiornamento

Chiudi il pannello e gli agenti remoti quando i profili sono inattivi.
Estrai la ZIP in una nuova cartella scrivibile e conserva la precedente.
Conserva la cartella dipendenze accanto ad alatin-local.mjs. Contiene i
file package.json e package-lock.json. L’installer aggiunge Playwright in
dipendenze/node_modules. Se manca la cartella, estrai di nuovo la ZIP completa.

macOS · Esegui 01-Installa.command nella cartella estratta. I profili restano
in ~/Library/Application Support/Imperium e non vanno spostati.

Riavvia il programma dalla nuova cartella e ricarica la web app sul telefono.
Il database delle risposte rimane nei dati dell’utente sullo stesso computer.
Se cambi computer, esporta i JSON delle attività e importali nel nuovo pannello.
Condividi solo le ZIP della release. La cartella usata può contenere dati personali.

In Nuova attività scegli Cruciverba o Versioni. Attiva il profilo e seleziona
la modalità. IA automatica è facoltativa e va scelta per ciascun profilo.
Dopo la conferma di avvio, può inviare risposte errate ad Alatin senza revisione.
Per controllarle prima di inviarle scegli IA su richiesta.

Il runner cerca le risposte confermate e chiede al modello solo le definizioni
mancanti. Verifica le tariffe delle tue chiavi prima di autorizzare i piani.
Dopo un errore 503 può fare un solo tentativo con un modello di riserva.
Ogni tentativo consuma il limite giornaliero. Se manca quota o il risultato
non è utilizzabile, controlla la proposta nel pannello.

Per i link diretti, dopo la conferma di Alatin il computer genera due file
in Soluzioni/Cruciverba o Soluzioni/Versioni nella cartella estratta.
Il TXT contiene le risposte in ordine di archiviazione. Il JSON conserva le
associazioni con le domande ed è il formato consigliato per l’importazione.
I file possono essere parziali e vengono rigenerati alla conferma successiva.
I tre profili dello stesso utente condividono l’archivio. Anche dal telefono
i file automatici vengono creati sul computer che esegue il runner.

AI FACOLTATIVA
Usa FreeLLMAPI Desktop per macOS dalla pagina ufficiale
https://github.com/tashfeenahmed/freellmapi/releases/latest
Scegli arm64 per Apple Silicon o x64 per Intel. Configura i tuoi fornitori,
controlla la tua chiave unificata e usa http://127.0.0.1:31415.
Collega una volta Claude Code al gateway usando la configurazione personale.
Il patcher legge ANTHROPIC_BASE_URL e ANTHROPIC_AUTH_TOKEN dalla sessione
o da ~/.claude/settings.json nella sezione env, solo per questo indirizzo locale.
Non inserire la chiave nel progetto o sul telefono. Non occorre riscriverla
a ogni avvio. Il gateway deve essere aperto. Se usi modelli tramite Claude Code
installa anche la CLI da https://code.claude.com/docs/en/setup.
Dal pannello usa Controlla collegamento e conferma i soli piani gratuiti.
Le indicazioni sui modelli derivano da piccole prove. Leggi Imperium-AI-Patcher.md.

REMOTE
Avvia-Remoto.command collega un profilo a scelta. Avvia-Tre-Profili.command
apre tre sessioni di Terminale. Usa https://imperium-pisans.pages.dev/ dal
telefono. Conferma sul Mac solo il tuo account. La credenziale di associazione
rimane nel Portachiavi di login. Usa Ctrl+C nelle sessioni per scollegarti.
Non avviare due attività contemporanee sullo stesso profilo. Con il remoto
attivo anteprime e risposte transitano su Supabase. Non inserire dati personali.

Codice e aggiornamenti https://github.com/Pisans-it/imperium/releases

## Archivio condiviso · Imperium 3.3

In Nuova attività scegli Cruciverba o Versioni, attiva il profilo,
incolla il link diretto di Alatin e conferma l’avvio. Per Enea usa il link
diretto in questo pannello se vuoi creare un archivio esportabile.

- Apprendimento. Compila le risposte nella scheda della proposta. Puoi prima
  incollare un elenco o caricare un TXT UTF-8 da Soluzioni e file, una risposta
  per riga nell'ordine dei campi da compilare. Verifica gli abbinamenti.
- Offline. Usa le soluzioni locali, incluse quelle importate. Si ferma in
  assenza di una corrispondenza completa. Alatin richiede comunque Internet.
- IA su richiesta. Riutilizza le risposte confermate. Sulle proposte mancanti
  puoi rispondere a mano o premere Chiedi all'AI. Rimangono i limiti impostati.

- IA automatica. Avvia il link per generare e inviare le risposte mancanti entro i limiti del profilo.

Le quattro modalità valgono per il profilo selezionato. Nessuna chiamata a modelli
in Offline o Apprendimento. Il catalogo locale può essere aggiornato senza
generare risposte. Il runner compila solo i formati riconosciuti, fino a
40 definizioni, 12 campi per modulo e 30 passaggi per versione, inclusi Continua.
Una conferma esplicita sul sito salva ogni parola o modulo corretto. La sola
fine dell'attività, senza un esito interpretabile, non conferma le risposte.

Soluzioni e file > Esporta JSON salva una singola attività indicata dal link.
Importa JSON legge anche il link dal file. Usa solo file fidati. Le importazioni
restano da verificare e non sovrascrivono voci già confermate. In Offline
possono essere inviate direttamente. Negli altri modi controllale prima.
Il database soluzioni.sqlite è nel percorso dati Imperium/patcher dell'utente
di sistema ed è condiviso dai tre profili, anche da remoto. La vecchia cache
è separata. Il ripristino della cache non modifica l'archivio.
I trasferimenti da telefono passano da Supabase. Non inserire dati personali.
Usa la stessa versione su tutti i computer e riavvia l'agente dopo l'aggiornamento.
