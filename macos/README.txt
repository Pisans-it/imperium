IMPERIUM PER macOS · Apple Silicon e Intel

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
