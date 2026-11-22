# Registro delle fonti — 22 novembre 2026

## Fonti attive nella demo

### YouTube

La [documentazione ufficiale dell’embed](https://support.google.com/youtube/answer/171780?hl=en) descrive il player e la modalità `youtube-nocookie.com`. Gli uploader possono disabilitare l’incorporamento. La demo conserva player, controlli e link al canale.

L’endpoint ufficiale oEmbed ha risposto **HTTP 200** per tutti e tre gli ID e ha restituito titolo, autore e iframe corrispondenti:

| Località | ID | Canale |
| --- | --- | --- |
| Sassolungo | `7NwoSzJZofg` | Villa al Bosco |
| Saalbach Hinterglemm | `7gikDXbCmVo` | WebCam NL |
| La Plagne, Bergerie | `8aT69PVOFWY` | TRINUM SnapMyRide |

Esempio verificabile: `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=7NwoSzJZofg&format=json`.

Questa verifica conferma la pubblicazione del player; non prova la continuità del flusso, la freschezza delle immagini, l’assenza di blocchi geografici o una licenza commerciale separata sul contenuto. Nessuna estrazione video, copia di thumbnail o ripubblicazione dei flussi.

### Foto-Webcam.eu

Le [condizioni del fornitore](https://www.foto-webcam.eu/webcam/infos/) consentono l’incorporamento e indicano espressamente il player iframe. Richiedono attribuzione leggibile e cliccabile alla pagina della webcam; le immagini non devono essere ritagliate o deformate. Usiamo il player originale, libero di adattare le immagini, e aggiungiamo il credito `www.foto-webcam.eu` fuori dal frame.

- [Renon / Berggasthof Plörr](https://www.foto-webcam.eu/webcam/ritten/): voce individuale verificata nella pagina delle condizioni.
- [Rudolfshütte / Weißsee](https://www.foto-webcam.eu/webcam/rudolfshuette/): voce individuale verificata nella pagina delle condizioni.
- [Zell am See](https://www.foto-webcam.eu/webcam/zellamsee/): webcam usata dallo stesso fornitore nell’esempio di iframe.

Formato ufficiale: `https://www.foto-webcam.eu/webcam/ID/?frame=1`, ricavato dallo snippet nella pagina `webcam/iframe/?wc=ID` (quest’ultima è una pagina di istruzioni, non il player). Sono fotografie aggiornate periodicamente con archivio/animazione, non necessariamente un flusso video in tempo reale. Lo stato resta non verificabile.

Verifica finale: tutti e sei gli endpoint rispondono HTTP 200. Nel browser sono state visualizzate immagini effettive su Sassolungo e Renon. Il video Sassolungo mostrava un timestamp precedente alla data del controllo: è un contenuto disponibile, non una diretta certificata. Renon mostrava immagini datate 22 novembre 2026. Nessuno dei due controlli alimenta un semaforo verde persistente.

## Fonti valutate ma non attivate

- [World Ski Cams](https://www.worldskicams.com/en/terms): le condizioni pubblicate consentono embed anche commerciale con attribuzione. Tuttavia sito ed endpoint embed hanno restituito **HTTP 402, DEPLOYMENT_DISABLED** durante la verifica diretta. Non sono stati inseriti nel catalogo attivo. La dichiarazione dell’aggregatore non è una verifica indipendente dei diritti a monte.
- [feratel](https://www.feratel.com/en/feratel-online-partners): programma gratuito di partnership con contatto e attivazione; nessuna richiesta inviata e nessun accordo attribuito al progetto.

## Privacy e limiti

Tutti i player richiedono un’attivazione esplicita per riquadro. Nessun frame, thumbnail remoto, font remoto, tracker o preconnect esterno prima del clic. L’attivazione non è persistita; le sole preferenze locali sono layout e ID delle camere. Il caricamento di un fornitore comunica comunque IP e dati tecnici, anche con YouTube in modalità privacy avanzata. Rimuovere un iframe interrompe nuove attività della pagina incorporata, non annulla i dati già trasmessi né elimina cookie esterni.

Il progetto non certifica i diritti a monte e non garantisce disponibilità o aggiornamento. Prima di monetizzare: riesaminare le condizioni vigenti, le singole fonti, l’hosting e gli obblighi relativi a pubblicità e consenso. La demo non include annunci o analytics.
