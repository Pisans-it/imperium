# Imperium

[Scarica la versione Windows consigliata](https://github.com/Pisans-it/imperium/releases/latest/download/Alatin-Windows-Imperium-Mobile.zip) · [Scarica per macOS](https://github.com/Pisans-it/imperium/releases/download/v3.3.1-macos/Alatin-macOS-Imperium-Mobile.zip) · [Tutte le versioni](https://github.com/Pisans-it/imperium/releases)

[Apri Imperium](https://imperium-pisans.pages.dev/) dal telefono. Verifica sempre il dominio prima di inserire credenziali o codici.

## Imperium 3.3.1 · Novità e aggiornamento

Chiudi il pannello e gli agenti remoti quando i profili sono inattivi.
Estrai la ZIP in una nuova cartella scrivibile e conserva la precedente.
Conserva la cartella dipendenze accanto ad alatin-local.mjs. Contiene i
file package.json e package-lock.json. L’installer aggiunge Playwright in
dipendenze/node_modules. Se manca la cartella, estrai di nuovo la ZIP completa.

Windows · Se aggiorni dalla 3.3.0, chiudi anche le finestre Chrome del runner.
Prima del primo accesso, sullo stesso PC e con lo stesso utente Windows,
copia dalla vecchia sottocartella alatin-bot le cartelle chrome-profile,
chrome-profile-2 e chrome-profile-3 (se presenti) nella cartella dipendenze
della nuova installazione.
Se avevi già rinominato la sottocartella, usa la vecchia dipendenze come origine.
Non sovrascrivere profili esistenti. Non copiare node_modules e non condividere
le cartelle dei profili, che possono contenere sessioni di accesso.
Esegui 01-Installa-Base.cmd e verifica il risultato con 00-Verifica.cmd.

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

Pannello personale per Android, iPhone, iPad e PC. Ogni utente accede con email, password e codice TOTP. Il servizio per Windows e macOS si avvia solo a richiesta. Le ZIP per Windows e macOS includono il runner Alatin 3.1 e il pannello Imperium 3.3.1.

[Codice su GitHub](https://github.com/Pisans-it/imperium) · [Pannello locale Windows](http://127.0.0.1:38731/) dopo aver aperto Apri-Alatin.cmd.

Su iPhone e iPad apri il sito in Safari e scegli Condividi → Aggiungi alla schermata Home. Se disponibile, attiva Apri come app web. Su Android usa il menu di Chrome. Accedi dall’icona dopo averla aggiunta.

“Ricorda questo dispositivo” conserva la sessione verificata nel browser. Deselezionalo sui dispositivi condivisi. Chi ha accesso al browser sbloccato può usare la sessione. Usa Esci per scollegarti. Un altro browser, una nuova installazione, la cancellazione dei dati o una sessione scaduta richiedono un nuovo accesso con 2FA.

## Tre profili sullo stesso PC

Su Mac usa 01-Installa.command, quindi Apri-Alatin.command. Per il remoto usa Avvia-Remoto.command o Avvia-Tre-Profili.command. Su Windows usa il pacchetto con il selettore dei profili. In Apri-Alatin.cmd scegli un profilo, premi Accedi ad Alatin e chiudi Chrome dopo il login. Ripeti per ogni account. Il profilo 1 usa il login già presente. Puoi aprire i tre profili locali in schede separate.

Per gestirli dal telefono chiudi eventuali finestre Avvia-Remoto.cmd e avvia Avvia-Tre-Profili.cmd. Si aprono tre finestre numerate. Associa ciascuna al medesimo account Imperium e verifica la mail sul PC. Il primo profilo mantiene l’eventuale associazione precedente con il suo nome originale. Seleziona un profilo alla volta dal menu dei PC. Cambiare profilo lascia in esecuzione le altre attività.

Usa un solo comando alla volta per profilo. Se avvii un’attività in locale, seguila e fermala in locale. Vale lo stesso per il telefono. Chiunque usi lo stesso utente Windows può accedere ai tre profili. I tre login Alatin devono essere distinti e autorizzati.

## Accesso ad Alatin dal telefono

Prima di allontanarti dal PC, aggiorna insieme il runner e la cartella imperium. Chiudi e riapri il collegamento remoto quando non sono in corso attività. Se il profilo è già associato, mantieni la stessa cartella e lo stesso utente Windows. Dal telefono seleziona il PC e il profilo, scegli **Accedi ad Alatin**, inserisci i dati Alatin e controlla il registro. Puoi usare **Controlla accesso** prima di procedere. Una sessione già aperta resta invariata. Per cambiare account usa un altro profilo o disconnettiti sul PC.

Usa esclusivamente PC e profili di cui ti fidi. L’app e il PC trattano la password in memoria. Il telefono cifra i dati con AES-GCM e protegge la chiave usando RSA-OAEP con la chiave pubblica ricevuta tramite Supabase. Il servizio di associazione e chi pubblica il sito devono essere fidati. Il comando cifrato scade dopo 20 secondi se non ritirato. Il PC usa la pagina ufficiale di Alatin e conserva la sessione Chrome. Nessun accesso automatico a Google, CAPTCHA o altri passaggi aggiuntivi. In quei casi completa l’accesso sul PC.

## Primo collegamento

1. Sul PC configura il runner e accedi ad Alatin con il suo profilo Chrome. Chiudi la finestra del login.
2. Metti questa cartella, chiamata `imperium`, accanto a `alatin-local.mjs`. Usa la ZIP completa con la cartella pannello e Node.js 24 o successivo su Windows. Il programma PC usa solo moduli integrati.
3. Sul telefono apri il sito HTTPS, crea un account con password univoca di almeno 12 caratteri, conferma l'email e registra l'autenticatore. Se usi un unico telefono puoi copiare la chiave manuale nell'autenticatore. Conserva un backup protetto del fattore. Il ripristino della password non rimuove il secondo fattore.
4. Sul PC esegui `Avvia-Remoto.cmd`. Inserisci sul telefono il codice di cinque gruppi visualizzato per cinque minuti. Sul PC controlla attentamente l'indirizzo e digita `AUTORIZZO` solo se è il tuo. In caso di dubbi chiudi la finestra.
5. Con la finestra aperta, prova **Test offline**. Le attività sul sito reale possono inviare risposte. Usa solo il tuo profilo e attività autorizzate. Non avviare un secondo runner con lo stesso profilo Chrome.
6. Per interrompere il collegamento premi Ctrl+C sul PC. Per rimuoverlo usa **Account e sicurezza**. Alla prossima connessione il PC rileverà la revoca. In caso di smarrimento del telefono revoca tutti i PC, disconnetti le sessioni e cambia password.

## Installazione web

- Usa il progetto Supabase indicato in config.mjs. La chiave nel client è pubblicabile. Non inserire mai chiavi amministrative. Su un nuovo progetto applica in ordine tutte le migrazioni in supabase/migrations, abilita email con conferma, TOTP e password di almeno 12 caratteri lato server. Aggiorna anche il dominio in public/_headers.
- Cloudflare Pages con build `npm run build`, cartella `dist`, ramo main e Node 22.12+ o 24. Configura l'URL HTTPS esatto in Authentication → URL Configuration su Supabase. Configura SMTP per poter inviare email a utenti esterni al team. Non autorizzare URL di anteprima non controllati.
- Per sviluppo usa `npm ci`, `npm test`, `npm run dev`. I test usano un database PostgreSQL locale in memoria con identità simulate. La build si verifica con `npm run build`.
- Pubblica soltanto dist. Proteggi gli account GitHub, Cloudflare e Supabase con MFA e limita chi può aggiornare il sito.

## Dati e limiti

Le tabelle private hanno RLS attiva senza accesso diretto. Le funzioni SQL verificano proprietà, sessione attiva e secondo fattore. Il dispositivo conserva la sua credenziale protetta da DPAPI in %LOCALAPPDATA%\\Imperium. Il profilo Alatin resta sul computer. Il servizio inoltra stato, scelte, brevi righe del registro e dieci esiti recenti al progetto Supabase. Gli amministratori del progetto hanno privilegi elevati. Nessun accesso al desktop o al terminale è offerto dall'interfaccia.

Ogni PC accetta un comando alla volta. Un comando non ritirato scade in 20 secondi. Attendi lo stato aggiornato prima di riprovare. I tempi dipendono dalla rete. La revoca non annulla operazioni già inviate al sito. In caso di perdita di rete prolungata il programma prova a fermare il runner. Prima di aprire il servizio ad altri verifica l'intero flusso con due account su dispositivi reali.

## AI Patcher da telefono

Aggiorna insieme il pannello locale e il programma remoto. Ogni agente legge dal PC selezionato i modelli disponibili tramite FreeLLMAPI Desktop, gli stessi limiti e la cache del profilo. La web app non richiede chiavi API. Con il patcher abilitato, l’anteprima filtrata dell’esercizio, la proposta, lo stato e la cronologia sintetica passano da Supabase. Non inserire dati personali nelle risposte. In IA automatica la conferma iniziale autorizza le chiamate per l’attività. Nelle altre modalità il modello si attiva solo su richiesta o per un test. Cloudflare, Gonka e Cohere usano direttamente FreeLLMAPI. Gli altri fornitori passano da Claude Code. Una correzione salvata può essere riutilizzata automaticamente.

Sul PC conferma i piani gratuiti solo se il tuo account non può generare addebiti. Le varianti OpenRouter con suffisso :free sono riconosciute automaticamente. Il catalogo è un filtro preventivo e non misura la quota residua di ogni servizio. In caso di 503 è previsto al massimo un secondo invio, preferendo un altro fornitore. Ogni invio conta nel limite giornaliero. Si può sempre compilare la proposta a mano.

## Collegamento automatico e consigli

Avvia FreeLLMAPI Desktop e usa la tua chiave unificata con Claude Code sul gateway http://127.0.0.1:31415. Il patcher legge la coppia ANTHROPIC_BASE_URL e ANTHROPIC_AUTH_TOKEN dalla sessione o dalla sezione env di ~/.claude/settings.json dell’utente. Non inserire segreti nei file del progetto. Ogni computer usa il proprio catalogo. Il pannello locale e quello remoto mostrano un consiglio per il modello selezionato. Le prove sono indicative e non misurano la qualità delle traduzioni lunghe.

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
