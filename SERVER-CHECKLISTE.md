# Server-Checkliste – Joum 4D Build (und JoumHome, WN Entrümpelung)

> **Für Claude:** Diese Liste vor JEDEM Server-Schritt durchgehen, offene Punkte aktiv ansprechen, fehlende Entscheidungen erfragen und neue Ideen/Funktionen hier eintragen. Nach dem Start: neue Funktionen erneut auf Server-Bedarf prüfen.
>
> Stand: 27.11.2026 · Legende: ☐ offen · ◐ vorbereitet · ☑ erledigt

## 0. Entscheidungen, die noch von dir kommen müssen
- ☐ Server-Anbieter in der EU (z. B. deutscher Anbieter mit Rechenzentrum in DE) – Größe/Kosten
- ☐ Zahlungsdienstleister für Treuhand/Etappenzahlung (muss lizenziert sein – Treuhand nicht selbst „verwahren“)
- ☐ Preismodell: Abo für Kunden? Gebühr je Auftrag für Handwerker? „Eigene Kunden“-Abo?
- ☐ KI-Kosten: wie viele KI-Bilder/Videos/Erkennungen pro Nutzer frei, was im Abo?
- ☐ Sprachen: App hat jetzt 24 Sprachen (Entscheidung: alle). Offen: Welche Sprachen bekommen beim Start Rechtstexte (Impressum, Datenschutz, AGB) und Store-Einträge? Empfehlung: DE + EN sofort, weitere nach Nachfrage – Rechtstexte nur professionell übersetzen lassen.
- ☑ Ein Konto für alle Apps (JoumHome + Joum 4D Build + WN + später weitere) – Entscheidung 27.11.: ja, Anmeldung ohne Passwort (Google, Facebook, Apple, Telefon, E-Mail)
- ☑ Entscheidung 27.11.: **erst nur kostenlose Wege**. Anmeldung vorerst NUR mit Google (Google Identity Services, kostenlos, ohne eigenen Server). Facebook, Apple, Telefon (SMS kostet), E-Mail: gesperrt bis später
- ☐ Google-Client-ID anlegen und in `js/konfig.js` eintragen (siehe Abschnitt 4) – **nächster Schritt für dich**
- ☐ Domains: joumhome.(de/com), Domain für Joum 4D Build, WN – je 10 Jahre + Auto-Verlängerung

## 1. Konten, Domains, Marke
- ☐ Cloudflare-Konto mit Zwei-Faktor-Anmeldung
- ☐ GitHub-Konto mit Zwei-Faktor-Anmeldung
- ☐ Domains kaufen (10 Jahre, Auto-Verlängerung, Domain-Sperre/DNSSEC an)
- ☐ Marke prüfen/anmelden: DPMA/EUIPO, Namen in App Store / Google Play frei?
- ◐ Hosting der Web-Apps über Cloudflare Pages (kostenlos, DDoS-Schutz, HTTPS) – Anleitung in README
- ◐ Sicherheits-Header (`_headers`) in joum-4d-build und wn-entruempelung – ☐ auch in joumhome-test

## 2. Server-Grundlage
- ☐ Server in der EU, Betriebssystem-Updates automatisch, Firewall (nur 80/443 + SSH mit Schlüssel)
- ☐ Server hinter Cloudflare (Proxy an) – schützt vor Überlastungs-Angriffen; Ratenbegrenzung für Login/API
- ☐ Getrennte Umgebungen: Test (Staging) und Live
- ☐ Geheimnisse (API-Schlüssel, Passwörter) nur in `.env` auf dem Server, nie in GitHub
- ☐ Überwachung: Erreichbarkeit, Fehler-Protokolle, Speicherplatz, Warnung per E-Mail/Push
- ☐ Last-Test (viele gleichzeitige Nutzer) vor dem Start

## 3. Datensicherung (Entscheidung: Offline-first + Cloud-Sync)
- ◐ App speichert jede Eingabe sofort lokal, Versionen, Papierkorb 30 Tage, Export/Import (fertig in der App)
- ☐ Cloud-Sync auf EU-Server: Konflikte zwischen Geräten sauber lösen (zuletzt geändert + Versionsverlauf)
- ☐ Fotos/Grundrisse/Videos in Objektspeicher (verschlüsselt), Größenlimits
- ☐ Backups mehrmals täglich, Kopie an zweitem Standort, 30 Tage aufbewahren
- ☐ Wiederherstellung regelmäßig TESTEN (nicht nur sichern)
- ☐ Vor jeder Datenbank-Änderung bei Updates: Sicherung + Rückweg (Rollback)
- ☐ Wiederherstellung auf neuem Gerät über Konto

## 4. Benutzerkonten & Sicherheit
- ☐ Rollen: Kunde, Handwerker, Mitarbeiter, Admin
- ◐ **Anmeldung mit Google** (in der App fertig, Konto-Seite, Abmelden; prüft Empfänger/Aussteller/Ablauf des Google-Ausweises). Gilt später für ALLE Apps (Joum 4D Build, JoumHome, WN)
  - ☐ Google Cloud Console (kostenlos): Projekt „Joum“ → OAuth-Zustimmungsbildschirm (App-Name, Support-E-Mail, Logo, Datenschutz-Link) → Anmeldedaten → OAuth-Client-ID „Webanwendung“ → Autorisierte JavaScript-Quellen: `https://joum-4d-build.pages.dev` (+ später eigene Domain) → ID in `js/konfig.js` eintragen
  - ☐ Mit Server: Google-Ausweis zusätzlich auf dem Server prüfen (Signatur), dann Cloud-Sync je Konto
  - ☐ Später (wenn gewünscht): Firebase/Supabase für weitere Wege
  - ☐ Meta for Developers: Facebook-App anlegen, Prüfung durch Meta bestehen
  - ☐ Apple Developer (99 €/Jahr): „Mit Apple anmelden“ ist im App Store Pflicht, sobald Google/Facebook angeboten werden
  - ☐ SMS-Codes kosten Geld je SMS (ca. 5–10 Cent) → Limit + Schutz vor SMS-Missbrauch (Captcha/App-Check)
  - ☐ Konten verknüpfen: gleiche E-Mail bei Google und E-Mail-Link = ein Konto; später weitere Anmeldewege hinzufügen
- ☐ Freiwillige Passwörter nur gehasht (z. B. Argon2/scrypt), Mindestlänge 10, Sperre nach Fehlversuchen
- ☐ Zwei-Faktor-Anmeldung optional für Kunden, Pflicht für Admin/Handwerker
- ☐ E-Mail-Bestätigung, „Passwort vergessen“, Sitzungen mit Ablauf, Abmelden auf allen Geräten
- ☐ Gemeinsamer Login JoumHome ↔ Joum 4D Build (Kunden brauchen KEIN zusätzliches Konto bei Drittanbietern)
- ☐ Sicherheitstest vor Start (OWASP Top 10: Einschleusung, Rechte, Uploads, Sitzungen)

## 5. Datenschutz & Recht (mit Anwalt/Steuerberater)
- ☐ Impressum, Datenschutzerklärung (DE/EN/NL), AGB, Widerrufsbelehrung
- ☐ Auftragsverarbeitungs-Verträge (AVV) mit Server-, Speicher-, KI-, Zahlungs- und E-Mail-Anbietern
- ☐ Kein Tracking ohne Einwilligung; falls Analyse: datensparsam, EU
- ☐ Löschkonzept: Konto löschen = Daten löschen (außer Aufbewahrungspflichten, z. B. Rechnungen 10 Jahre)
- ☐ Treuhand, Gebühren, Umgehungsverbot in AGB, Verbraucherrecht
- ☐ Digitale Unterschrift (Nachtrag, Abnahme) rechtlich prüfen
- ☐ Steuer: § 35a-Hinweise, Änderungen ab 2027 prüfen; GoBD für Rechnungen/Belege
- ☐ Haftungsausschluss für Anleitungen/KI-Empfehlungen; Fachinhalte prüfen lassen (RAL, Dach, Bad-Abdichtung, Wasser § 12 AVBWasserV, Elektro VDE, Lüftung DIN 18017-3, Gas)
- ☐ GEG/„GModG“-Grenzwerte aktuell halten (Dämmrechner)

## 6. KI-Server (ersetzt Shorty & Co. – Kunden bleiben in DEINER App)
- ☐ KI-Schlüssel nur auf dem Server; App ruft eigenen Server auf, nie direkt den KI-Anbieter
- ☐ Grundriss-Erkennung aus Foto/PDF: Wände, Maße, Tür, Fenster, Fallrohr, Schächte → automatisch in Planer
- ☐ Handschrift in Skizzen erkennen („Licht“, „TV“, „Bild?“)
- ☐ Raum aus Foto erkennen (Maße, vorhandene Objekte), Produkt aus Foto erkennen
- ☐ Fotorealistische Bilder im gewählten Stil
- ☐ KI-Videos (Kamerafahrten durch Fotos, neue Blickwinkel) – Kosten je Video, Warteschlange
- ☐ KI muss die **Raumregeln** der App einhalten (Raum-Inventar, Tür frei, Bewegungsflächen, Lüftung, Schutzbereiche) – Ergebnis immer durch `pruefen()` prüfen lassen, bevor es angezeigt wird
- ☐ Kostenbremse: Limits je Nutzer/Tag, Abo-Stufen, Missbrauchsschutz
- ☐ Inhaltsprüfung von Uploads (keine fremden geschützten Inhalte, keine personenbezogenen Daten Dritter in Bildern veröffentlichen)

## 6a. Null Kosten pro Kunde (Grundregel für jeden Server-Ausbau)
Ziel: Wenn ein Kunde Bilder, Videos oder Erkennungen abruft, kostet dich das **nichts extra**. Vor jeder neuen Server-Funktion prüfen:
- ☑ Grundriss-Erkennung (PDF, Foto, Screenshot) läuft **im Handy des Kunden**: pdf.js + eigene Wand-Erkennung + Tesseract-Texterkennung (alles Open Source, Apache-2.0, liegt in `js/vendor/pdf` und `js/vendor/ocr`). Kein Upload, keine Kosten
- ☑ Fotorealistische Bilder (Pathtracer), Videos (Aufnahme im Browser), 3D, HDRI-Licht: alles **im Gerät** gerechnet → 0 € pro Abruf
- ☑ Dateien (Modelle, HDRI, Texterkennung ~13 MB) liegen als statische Dateien auf Cloudflare Pages: Datenverkehr kostenlos und unbegrenzt, keine Kosten pro Download. Einzeldatei-Grenze 25 MB beachten
- ☐ **Keine bezahlten KI-Schnittstellen pro Aufruf** für Bilder/Videos (kein OpenAI-Bild, Runway, Kling, Higgsfield o. Ä. auf deine Rechnung). Wenn KI-Server, dann nur **eigenes Open-Source-Modell** auf eigenem Server zum Festpreis
- ☐ KI-Server für schwierige Pläne/Handskizzen ist vorbereitet: in `js/konfig.js` `kiServer: 'https://…'` eintragen → Knopf „Mit KI-Server erkennen“ erscheint. Schnittstelle: `POST /grundriss` (JPEG) → `{ linien:[[x1,y1,x2,y2]], oeff:[{x,y,b,o}], cmPx }`. Ohne Eintrag bleibt alles im Handy
- ☐ Server nur mit **festem Monatspreis** (z. B. eigener Rechner zu Hause oder Mietserver mit fester Pauschale, kein „pay per use“). Ausgaben-Grenze beim Anbieter auf 0 € Zusatzkosten stellen bzw. Budget-Alarm
- ☐ Erzeugte Bilder/Videos der Kunden **nicht auf deinem Server speichern** (bleiben im Handy bzw. Google Drive des Kunden). Falls doch Cloud: Cloudflare R2 (kein Gebühr für Abrufe) mit festen Größen-Grenzen pro Kunde
- ☐ Limits je Kunde/Tag am Server (z. B. 20 Erkennungen), Warteschlange statt mehr Rechenleistung, Ergebnisse zwischenspeichern (gleiche Datei nicht zweimal rechnen)
- ☐ Kein Dienst, der pro Nutzer oder pro Anfrage abrechnet, ohne dass du es vorher bestätigst

## 6b. Grundriss-Erkennung per KI-Server (später, Kosten nur Festpreis-Server)
Heute (v69) läuft die Erkennung komplett im Handy mit Faustregeln. Grenze: ungewöhnliche Zeichnungen, Abriss-/Neubau-Markierungen, sehr dünne Wände. So machen es die Großen: Planner 5D (KI + Designer prüft, 1–3 Min., Server), RoomSketcher „AI Convert“ (Server), magicplan (Plan als Hintergrund zum Nachzeichnen, ca. 20 $ pro Plan), Coohom (automatische Wanderkennung). Alle rechnen auf eigenen Servern – keiner komplett im Handy.
- ☐ Open-Source-Kandidaten prüfen (Lizenz vor Nutzung juristisch klären!):
  - DeepFloorplan (ICCV 2019, TensorFlow, vortrainiertes Modell) – Lizenz GPL-3.0: auf eigenem Server nutzbar, Änderungen am Code bei Weitergabe offenlegen
  - CubiCasa5K (5.000 Pläne, 80 Klassen, PyTorch-Modell) – Datensatz nach meinem Stand nur nicht-kommerziell → für die App ungeeignet, außer mit Lizenz von CubiCasa
  - MLSTRUCT-FP (Code MIT, ~950 Pläne mit Wand-Polygonen, Datensatz auf Anfrage, kein fertiges Modell) – gut zum eigenen Nachtrainieren
- ☐ Eigenes Modell: mit eigenen, freigegebenen Plänen nachtrainieren (Kunden-Pläne NUR mit Einwilligung), als ONNX exportieren → läuft evtl. sogar im Handy (onnxruntime-web, WebGPU) = 0 € pro Abruf
- ☐ Schnittstelle bleibt: `POST /grundriss` → `{ linien, oeff, cmPx }` (KONFIG.kiServer). Ergebnis immer in der App korrigierbar (wie Planner 5D „Designer prüft“ – bei uns prüft der Nutzer mit „Im Plan korrigieren“)
- ☐ Keine bezahlte Erkennungs-API pro Plan (Planner 5D B2B, RoomSketcher) – widerspricht 6a

## 7. Marktplatz (Kunde ↔ Handwerker)
- ☐ Echte Handwerker-Konten (statt Beispieldaten), Prüfung: Handwerksrolle (Meisterpflicht), Gewerbe, Haftpflicht – mit Ablaufdatum/Erinnerung
- ☐ Score-Regeln fair, Einspruch möglich, Bewertungen nur nach echtem Auftrag
- ☐ Umkreis 50–70 km (Geodaten), sofort annehmen oder EIN verdecktes Gegenangebot
- ☐ Zahlung über lizenzierten Dienstleister in Etappen, Freigabe nach Abnahme, Mängel halten Geld zurück
- ☐ Umgehungsschutz: Gebühr bei Annahme, Kontakt erst danach, Chat filtert Nummern/E-Mails, App-Telefonnummer, Auffälligkeiten erkennen
- ☐ Rechnungen, Garantie, PDF-Protokolle (Nachtrag, Abnahme) im Projekt
- ☐ Benachrichtigungen: Push, E-Mail, ggf. WhatsApp Business API

## 8. Preise & Produkte
- ☐ Händlerpreise über Affiliate-Feeds/Partnerschaften (kein Scraping), Partner-Links kennzeichnen
- ☐ Preiswecker mit Benachrichtigung
- ☐ Werkzeug leihen: Verleih-Partner in der Nähe

## 9. Apps & Stores
- ☐ Native App (iOS/Android) für LiDAR-Messung, Kamera, Push – oder PWA zuerst
- ☐ Store-Einträge DE/EN/NL (Untertitel: Plan. Bau. Fertig. / Plan. Build. Done. / Plan. Bouw. Klaar.)
- ◐ Oberfläche in 24 Sprachen (Kern fertig), Großschrift/Kontrast (fertig)

## 10. Verknüpfungen
- ☐ JoumHome-Ticket → Renovierungsprojekt per Schnittstelle (heute: Direktlink `#/ticket?...`)
- ☐ Abnahme/Rechnung zurück an das Objekt in JoumHome (Anlage V, Wartungsplan, Garantien)
- ☐ WN Entrümpelung: Team-Server (`server/`) hinter Cloudflare, `.env` sicher, KI-Schlüssel nur dort

## 11. Vor dem Start (Go-Live)
- ☐ Alle Punkte oben „☑“ oder bewusst verschoben
- ☐ Backup-Wiederherstellung getestet, Last-Test bestanden, Sicherheitstest bestanden
- ☐ Rechtstexte online, AVVs unterschrieben
- ☐ Test mit echten Nutzern (Kunden + 2–3 Handwerker)
- ☐ Notfallplan: Wer macht was, wenn der Server ausfällt / Daten verloren gehen

## Ideen-Eingang (neue Ideen → hier eintragen, dann einsortieren)
- ☐ **Bauamt automatisch anschreiben** (Bauamt-Check ist fertig, heute: E-Mail öffnen/Kopieren/PDF): Server versendet die Anfrage im Namen des Nutzers (Antwort geht an seine E-Mail), Datenbank der Bauämter mit E-Mail je Landkreis/Stadt pflegen, Eingangsbestätigung im Projekt speichern. Bauantrag selbst nur über den Online-Dienst „Digitaler Bauantrag“ (EfA, 13 Länder) bzw. mit Entwurfsverfasser – später Schnittstelle (XBau) prüfen. Rechtlich klären: Haftung für Ersteinschätzung, Landesregeln jährlich aktualisieren
- ☐ **„Andere KIs fragen“** (Knopf im Studio ist fertig, wartet auf Server): Endpunkt `POST /raum-ideen` auf dem Joum-Server; Server fragt Sprach-KI (Grundriss-Ideen als JSON) und Bild-KI (Foto im Stil). Antwortformat siehe `js/stile-mehr.js`. App prüft jede Idee mit den Raumregeln, nur Bestandenes wird gezeigt. Adresse in `js/konfig.js` → `kiServer` und in `_headers` bei `connect-src` freigeben. Interior AI/RoomGPT & Co. haben meist keine offene Schnittstelle – deshalb eigene KI-Anbindung mit Lizenz (Kosten je Anfrage, Limits im Abo)
- ☐ **Treppen-Rückmeldungen lernen**: 👍/👎 und übernommene Treppen liegen in `S.lernen` → anonym an den Server, auswerten, Regeln/Vorschläge verbessern. Norm-Warnungen werden NIE automatisch abgeschaltet – nur von Fachleuten geprüft angepasst. Landesbauordnungen je Bundesland (Abweichungen z. B. Geländerhöhe) als Datenbank pflegen
- ☐ Studio: KI-Server erzeugt zusätzliche, freie Grundriss-Ideen (z. B. nach Vorbild-Video/-Bild) – Ergebnis immer durch die App-Regeln prüfen; Möbel-Modelle je Stil realistischer (Hersteller-3D-Modelle)
- ☐ **Vorbild-Bild & Skizze per KI auswerten** (geführter Start, Schritt 1): Möbel/Stil aus dem Vorbild erkennen und als Wünsche vorauswählen; Maße und Fenster/Tür aus Skizze/Foto ablesen – Ergebnis immer durch `platzieren()`/`pruefen()` (Fenster-, Tür-, Abstandsregeln) laufen lassen; danach fotorealistisches Bild der gewählten Variante
- ◐ **Bezahlte Fachfrage an Profis** (Oberfläche fertig 28.11., Testphase ohne echtes Geld – `js/fachfrage.js`, Provision `FF.provision` = 20 %, Frist 48 h, Umgehungsschutz für Nummern/E-Mails, Profi-Bereich zum Antworten): Architekten/Handwerker haben eigene Konten, Kunde stellt Frage mit Fotos/Plan, sieht Festpreis vorher, zahlt beim Absenden; Geld wird über lizenzierten Zahlungsdienst (z. B. Stripe Connect / Mangopay, Marktplatz-Modus) vorgemerkt und erst bei Antwort ausgezahlt – Provision für Joum automatisch abgezogen, keine Antwort in X Tagen = Geld zurück. Braucht: Server, Profi-Prüfung (Kammer/Handwerksrolle), AGB, Rechnungen/Gutschriften, Steuer (USt auf Provision). Für den Start noch: Fragen/Antworten über Server statt nur im Gerät, Push an Profi, echte Profi-Konten, Bezahlung anbinden, `FF.demo` auf false
- ☐ Preise der Vorschläge aus Händler-Feeds statt Richtwerten
- ☐ **Volle Übersetzung** aller Anleitungen, Hinweise und Assistent-Antworten in alle 24 Sprachen (KI-Übersetzung über Server, einmal erzeugt und gespeichert; danach von Muttersprachlern prüfen lassen – besonders Sicherheitshinweise Elektro/Gas)
- ☐ **Bessere Spracherkennung & Sprachbefehle** über Server (funktioniert dann in jeder App/jedem Browser, versteht freie Sätze in allen Sprachen statt Schlüsselwörtern)
- ☐ Natürliche Stimmen für alle 24 Sprachen (Türkisch, Arabisch, Ukrainisch usw. klingen auf manchen Handys sonst roboterhaft)
- ☐ Vorlesen: heute Stimme des Geräts (kostenlos, offline). Später optional natürliche KI-Stimmen über den Server, mehrsprachig (DE/EN/NL/TR/AR …) für Menschen, die nicht lesen können; Hilfe-Texte zentral pflegen und übersetzen.
- ☐ Planungs-Assistent: freies Gespräch per KI-Sprachmodell auf dem Server (heute Regeln im Gerät). Ergebnis-Format beibehalten: Thema, Maße, Wünsche → Vorschläge; KI-Vorschläge immer durch `pruefen()` und die Raumregeln laufen lassen.
- ☐ Fotorealistische Bilder und KI-Videos aus dem 3D-Raum/Garten (3D-Bild + Stil als Vorlage an ein KI-Bild-/Videomodell). Kosten je Bild/Video, Limits im Abo; Kunden bleiben in der App (kein Konto bei Drittanbietern).
- ☐ Installationsplan als PDF für Elektriker und Sanitär (Leitungen zur Kücheninsel, Bad, Lüftung) – aus den Regeln der App erzeugt.
- ☐ Hersteller-Daten für Küchengeräte (Muldenlüfter-Maße, Abluft/Umluft-Sets, Kochfeld-Anschlusswerte) über Händler-/Hersteller-Feeds.
- ☐ **CLI-Anything (HKUDS, Open Source, Apache-2.0/MIT – Lizenz vor Nutzung prüfen) – nur für den eigenen Festpreis-Server (6a), nicht in der App:** macht Desktop-Programme (z. B. Blender, GIMP, LibreOffice) per KI-Agent steuerbar. Möglicher Nutzen: Blender auf dem eigenen Server rendert fotorealistische Bilder/Videos aus unseren 3D-Daten (Export als glTF) → kostenlos pro Abruf, nur Serverkosten; GIMP/LibreOffice für Planmappen/Angebote als PDF. Erst prüfen, wenn ein Server da ist; Warteschlange + Limits je Kunde
- ☐ Zeitaufwand (Anfänger/Fortgeschritten/Profi): Richtwerte später mit echten Zeiten aus abgeschlossenen Aufträgen verbessern (Server sammelt anonymisiert: Arbeit, Menge, Stunden). Handwerker-Angebote können den Profi-Aufwand übernehmen.

## Erledigt in der App (ohne Server)
- ☑ **Keine Emojis mehr (v63):** einheitliche Linien-Symbole (sym()) in Anschlüssen, Fachfrage, Haus, Laser, Studio, Teilen, Treppe usw.; Beispiel-Galerie mit in Code gezeichneten Mini-Grundrissen (Möbelsymbole wie in der Planmappe), Garten- und Haus-Zeichnung.
- ☑ **Neuer, einfacher Aufbau (v62):** Start = Neues Projekt · Meine Projekte · Beispiel-Galerie (Wohnung, Haus, Küche, Bad, Gäste-WC, Schlaf-, Kinder-, Arbeitszimmer, Ankleide, Fitness, Hauswirtschaft, Garage, Wintergarten, Garten, Dach) – jedes Beispiel sofort eingerichtet im Vollbild-3D, „Als mein Projekt übernehmen“. Projekte öffnen direkt im 3D. Nach der Skizze werden alle Räume automatisch nach Raumtyp eingerichtet; „✦ Ideen“ als Wisch-Karten (Raumtyp + Stil wählbar), „Nächster Raum ›“ führt Raum für Raum. Untere Leiste nur noch Start · Projekte · Profi · Mehr.
  - ☐ Später: Vorschaubilder (3D-Schnappschuss) auf den Projektkarten, mehrere Etagen, Haus außen/Garten als Zonen in der Raumleiste.
- ☑ **Designer-Vorschläge (v61):** Möbel werden als Gruppen geplant statt einzeln in Ecken geschoben. Wohnzimmer: Klassisch, Sofa frei mit Konsole, Gesprächsrunde, Medienwand + Leseecke, Zwei Zonen mit Regal. Schlafzimmer: Klassisch (Nachttische beidseitig), Bett frei mit Kopfteil-Wand, Blick ins Grüne + Leseplatz. Arbeitszimmer: Licht von der Seite, Chef-Schreibtisch frei, Fokus an der Wand (Stuhl immer am Tisch). ☐ Später: Designer-Gruppen auch für Esszimmer, Küche, Bad, Kinderzimmer.
- ☑ **Heizlast-Überschlag (v60, Idee von autarc):** Raum für Raum aus der Skizze (Außenwände, Fenster, Türen, Boden, Dach, Innenwände zu kälteren Räumen, Lüftung), U-Werte nach Baujahr, Norm-Außentemperatur, Warmwasser → Wärmepumpen-Größe; im 3D „Heizlast“ und Planmappe Blatt 4; „Heizungsbauer fragen“ füllt die Fachfrage vor. ☐ Später: Norm-Außentemperatur automatisch aus PLZ, hydraulischer Abgleich (Verfahren B), Heizkörper-Check, Angebot – nur mit Fachbetrieb, normgerecht.
- ☑ **Realismus mit Open Source, ohne Abo (v59):** 3D-Technik auf three.js r187 gehoben (mit Übersetzungsschicht für alten Code); echtes Umgebungslicht aus HDRI-Panoramen (Poly Haven, CC0) – Himmel/Garten vor Fenstern und Türen; weiche Eckschatten (GTAO), Lichtschein nachts; echte 3D-Möbelmodelle (Khronos/Wayfair, CC0/CC BY 4.0, Seite „Lizenzen“); **Foto berechnen** im Handy mit Pathtracer (three-gpu-pathtracer, MIT); **Video-Rundgang** wird im Handy aufgenommen (MP4/WebM, teilen/speichern); **Planmappe** wie beim Architekten in Code (möblierter Grundriss, Explosions-Axonometrie, Raumliste, PDF); KI-Foto mit 6 Motiv-Vorlagen (Katalog, Abend, Rohbau, Garten, Drohne, Nacht) zum Teilen in Gratis-KI-Apps.
- ☑ **3D im Vollbild wie Immobilien-Websites:** Raumleiste unten (Raum antippen = hinlaufen), Mini-Grundriss mit Standort oben rechts, Raumname + Materialien unten links, Rundgang/Schnitt/Tour/Video/Gestalten/Möbel/Foto/Pläne/Kosten in einer Zeile.
  - ☐ Später: mehr echte Möbelmodelle (eigene oder Hersteller-Modelle), Entrauschen der berechneten Fotos, mehrere Etagen.
- ☑ **Ankleide / Kleiderzimmer (v58):** eigene Raumart statt Schlafzimmer – nur Schränke, offene Ankleide-Systeme, Kleiderstangen (einfach/doppelt), Deckenhängeregal, Kleiderständer, Schuhregal, Schubladenschrank, Insel ab 2,5 m Breite; keine Betten, Tische, Sofas oder Wohn-Deko. 5 Ideen (U-Form, Boutique offen, Schrankwand, Insel, nur Hängeregale), 3D mit hängender Kleidung.
- ☑ **Präsentation wie Immobilien-Exposé (v56):** Räume werden aus der Skizze einzeln erkannt (auch Zwischenwände/T-Stöße), Nacht-Ansicht von oben mit Raum-Nummern, Raumkarte (Nr., Name, m²/sq ft, Fenster/Türen), Raumliste, Blick Grundriss/Schräg/Ankunft (vor der Haustür), „Hineinlaufen“ fliegt in den Raum und startet den Rundgang, Raum umbenennen (Nassraum-Warnung je Raum), Boden je Raum oder alle Räume. „Realistisch“: Umgebungsverdeckung (SSAO), Lichtschein der Leuchten, Filmlook (abschaltbar für ältere Handys).
- ◐ **KI-Foto wie im Reel (Claude Code + Higgsfield):** Knopf „✦ KI-Foto“ erzeugt heute Vorlage-Bild + englische Beschreibung (Materialien, Möbel, Blickwinkel) zum Teilen in eine KI-App. ☐ Server: Endpunkt `POST /ki-render` (Bild + Beschreibung) → Higgsfield-API (oder fal/Replicate) mit Schlüssel NUR auf dem Server; Bild-zu-Bild mit Struktur-Erhalt (Wände/Fenster dürfen sich nicht verschieben), Bild-zu-Video für Kamerafahrten durch die Räume. Kosten laut Higgsfield: Bilder ab ca. 0,3 Cent, Video ab ca. 4–12 Cent je Sekunde → im Abo mit Monatskontingent, Ergebnisse je Raum speichern (nicht doppelt erzeugen). Danach in der Präsentation: Raum antippen → fotoreales Bild/Video statt 3D.
- ☑ **Skizze → 3D-Modell (v55):** Linien rasten wie in SketchUp an Endpunkten/auf Linien ein, Fluchtlinien, offene Enden orange, geschlossene Räume blau mit m². Daraus begehbares 3D: Von oben / Durchlaufen (Kollision, nur durch Türen), Tag/Abend. Jede Wand **beide Seiten** einzeln, Boden in Skizzenform, Decke + Licht. ~45 Materialien nach Trends 2026 (Akustik-Lamellen, Filz-Hexagon/-Rillen, Spaltholz, Kannelur, Kalk-/Lehmputz, Venezianisch, Mikrozement, Sichtbeton, Riemchen, Naturstein, Metro, Zellige, Glasbausteine, Mooswand, Kassetten, Boiserie, Color Blocking, Tapeten; Boden: Dielen, Fischgrät, Chevron, Versailles, Terrazzo, Zementfliesen, Schachbrett, Travertin, Cotto, Kork, Linoleum, Gießboden, Sisal). 10 Stil-Ideen, Türen/Fenster an Tipp-Stelle, Möbel aus Katalog (drehen, verschieben, Maße, Farbe), Kosten grob + Hinweise (Nassraum, kein Fenster, Hall, Möbel in Wand).
  - Später mit Server: echte Produktfotos/Texturen der Händler, KI erkennt Handskizze (Freihand) als Wände, mehrere Geschosse.
- ☑ Offline-App mit allen Räumen, Anleitungen, 3D, 4D-Bauablauf, Kino-Tour, Vorher/Nachher-Film
- ☑ KI-Raumprüfung (Regelwerk), Wasser/Abwasser/Elektro-Planer, Teile in 3D
- ☑ Datensicherung lokal: Versionen, Papierkorb, Export/Import
- ☑ Sicherheits-Header, Router-/Scroll-Fehler behoben
- ☑ Bauamt-Check: Adresse → zuständiges Bauamt (PLZ-Suche OpenPLZ, kostenlos), 15 Vorhaben mit Ampel je Bundesland, Denkmal/WEG/Mieter-Hinweise, fertige Anfrage (E-Mail/Kopieren/PDF), Online-Dienste BY/HH/HB
- ☑ Schneller Start (1 Datei, 3D lädt bei Bedarf), neue Startseite, Möbel per Kamera (AR, Android/Chrome)
- ☑ „Bauteile erklärt“ in echtem 3D (ohne Server): Holzständerhaus + Dachstuhl, Holz mit Maserung, Schatten, Beschriftung mit Linie/Punkt, Montage, Vorlesen, Reel-Export – als Nächstes Mauerwerk, Trockenbau, Bad-Installation
- ☐ KI-Video im Stil der Reels (Start-/Endbild → Video-KI über fal.ai o. ä., ca. 0,03–0,75 $/Sek.) – Konto beim Anbieter nötig, Entscheidung offen
- ☑ Treppen-Planer nach DIN 18065/MBO: Steigung, Auftritt, Schrittmaß, Laufbreite, Kopfhöhe aus Deckenöffnung, passt in den Raum, Podest, Türen (Absatz ≥ Türbreite, keine Tür neben Stufen), KI-Vorschläge, Rückmeldungen
- ☑ 24 Einrichtungsstile + Stil-Mix (80/20, 70/30, 50/50) im Studio
- ☑ Raum-Studio für alle Innenräume: Raum antippen → 3D + 8 Stile mit eigenen Möbeln/Farben/Preisen + Grundriss-Ideen (Trennwand/Zonen, WC abgetrennt, Hauptstück frei, an einer Wand, klassisch) → direkt ändern, übernehmen, 4D-Film, Einkaufsliste
- ☑ Geführter Projektstart (jetzt im Studio aufgegangen): Foto+Zollstock / Skizze zeichnen / Skizze fotografieren / Vorbild-Bild / Maße → Maße mit Fenster → Wünsche, Stil, Budget → 3 Varianten mit Plan, Machbarkeit (Fenster/Tür/Platz), Kosten, Material, KI-Alternativen
- ☑ Sprachsteuerung: sprechen → App öffnet die Seite, Ziel-Knopf blinkt schwarz-weiß; Eintipp-Weg ohne Mikrofon
- ☑ 24 Sprachen (DE, EN, TR, AR, PL, RU, UK, RO, NL, FR, IT, ES, PT, SV, DA, NO, FI, CS, SK, HU, EL, HR, SQ, FA): Menüs, Startseite, Räume, Ansagen, Sprachbefehle; Arabisch/Persisch von rechts nach links. Neue Sprachen mit Kern-Wortschatz, Rest auf Englisch
- ☑ Bluetooth-Laser (ohne Server, kostenlos, Web Bluetooth): Leica DISTO (Bluetooth Smart) und Bosch GLM … C. Skizze → „📏 Messen“ → Wand antippen → messen → Maß steht an der Wand → „Maße übernehmen“. Auch in jedes angetippte Zahlenfeld. Nur Android/Chrome (iPhone: Apple sperrt Web Bluetooth; Ausweg Tastatur-Modus des Lasers). Header: `bluetooth=(self)`. Mit echtem Gerät noch zu testen
- ☑ Studio: Waschraum mit 6 eigenen Ideen (Turm, unter Arbeitsplatte, Schubladen-Sockel, unsichtbar im Schrank, Wäsche-Station, klassisch); Teile tauschen inkl. „übereinander stapeln“; ✏️ Stift auf dem Plan + 💬 Wunsch in Worten (Regal mit Schubladen, unsichtbare Tür …) – Erkennung über Stichwörter im Gerät. ☐ Handschrift/freie Sätze per KI-Server
- ☑ Studio „Boden, Wände, Decke“: 12 Boden-Muster (Schiffsboden, Landhausdiele, Fischgrät, Chevron, Tafel, Fliesen 30×60/60×60/120×60, Mosaik, Sechseck, Marmor, Beton) mit Farben; jede Wand eigene Farbe oder Fliesen (halb-/raumhoch); Decke + Lampen; Innenansicht; eigenes Material/Produkt per Foto als Textur; Farb-Check „Passt das zusammen?“; Kosten Boden/Wände. ☐ Später per KI-Server: Produkt auf Foto freistellen und als echtes 3D-Modell, Produkt im Handel wiederfinden (Preis, Link)
- ☑ Wände einziehen/verschieben in jedem Raum inkl. Garage (Trennwand, halbhoch, Glas, Raumteiler, Vorwand; Durchgang links/rechts/beidseitig/Mitte); Waschraum-Nische hinter Trennwand; Kinderzimmer: Hochbett+Schreibtisch, Hochbett+Höhle, Etagenbett, Hochebene (oben Spielwiese, unten Betten), Hausbett
- ☑ Haus außen planen (#/haus, 3D): Dachform, Neigung, Dachüberstand, Dach abnehmen/erneuern (Gerüst), Dachausbau, Gauben, Dachfenster, Solar, Aufstockung, Carport, Garage, Vordach, Terrassendach, Wintergarten, Balkon, Anbau, Gartenhaus, Zaun – Kosten + Bauamt-Link je Baustein. ☐ Später: Foto vom eigenen Haus → Maße/Dach per KI-Server übernehmen
- ☑ Ein Knopf „Funktionen“ (Sprache mit Suche + Gerätesprache automatisch, KI-Stimme wählen/probehören/Tempo, Hilfe & Vorlesen, Ansicht, Konto); schwebender Stift über Mikrofon/Vorlesen im Studio. ☐ Natürliche KI-Stimmen über Server
- ☑ Möbel-Katalog mit über 100 Möbeln in 13 Kategorien (Maße + Preisrahmen, Suche, passend zum Raum zuerst) und „Eigenes Möbel per Foto“: umranden, draufskizzieren, Typ + Maße → steht im Raum mit Foto-Oberfläche; „Nachbauen lassen“ → Schreiner fragen (Foto + Skizze hängen dran). ☐ Per KI-Server: Möbel auf Foto automatisch erkennen/freistellen, Maße schätzen, echtes 3D-Modell, ähnliche Möbel im Handel finden (Preis, Link)
- ☑ Fitnessraum: 25 Fitnessgeräte (Laufband, Crosstrainer, Rad, Rudergerät, Power Rack, Kraftstation, Kabelzug, Hanteln, Boxsack, Sprossenwand …), großer Sicherheitsspiegel immer dabei, 5 eigene Ideen, keine Tische/Sofas mehr; Gummiboden-Optik
- ☑ 2D-Plan im Studio: Möbel mit dem Finger verschieben (5-cm-Raster, Einrasten an Wänden), Antippen → Drehen/Ändern/Zurücksetzen, sofortige Prüfung (Tür, Überschneidung, Fenster)
- ☑ Ganze Wohnung (#/wohnung): Räume zu einem Grundriss zusammensetzen, verschieben (rastet ein), drehen, Wohnfläche, Kosten, 3D, Teilen. ☐ Später: Türen zwischen Räumen automatisch, mehrere Etagen
- ☑ PDF für Handwerker (#/druck): Grundriss mit Maßen, 3D-Bild, Einrichtungsliste mit Maßen/Preisen, Boden/Wände/Decke mit m², neue Wände, Hinweise, Kosten – über „Drucken → Als PDF speichern“
- ☑ Teilen per Link ohne Server (Entwurf komprimiert im Link, ohne Fotos); Empfänger: 👍/👎, Kommentar, „mit meinen Änderungen zurück“. ☐ Server: Live-Kommentare, Abstimmung, Fotos mitschicken
- ☑ Vorher/Nachher-Schieberegler (Raumfoto ↔ 3D-Entwurf), Möbel auf dem Foto wegradieren (im Gerät). ☐ KI-Server: fotorealistisch radieren, Entwurf perspektivisch ins Foto setzen
- ☑ Ähnliches finden: Foto an Google Lens teilen, Suche in 7 Shops (IKEA, OTTO, home24, XXXLutz, Amazon, Google Shopping, Kleinanzeigen). ☐ Server: Bildsuche + Preisvergleich direkt in der App, Partner-/Affiliate-Verträge (Kennzeichnung „Werbung“)
- ☑ Plan-Editor groß (Vollbild), freies Drehen in 15°-Schritten / Regler; Kopfleiste und Funktionen-Blatt im JoumHome-Stil (Hilfe, Sprachhilfe männlich/weiblich + Tempo, Sprache, Funktionen, Profil)
- ☑ Deko & Wohnlichkeit: Stufen Schlicht/Dezent/Gemütlich/Viel Deko (Standard: Gemütlich), Deko je Raum (Teppich, Pflanzen, Bilder, Bodenvase, Korb, Lichterkette, warme Stehleuchte), auf Möbeln Kissen, Decken, Bücher, Vasen, Kerzen, Lampen in Stilfarben; warmes Licht, Vorhänge, wärmere Wände, 🌙 Abendlicht; Deko-Kategorie im Möbel-Katalog
- ☑ Logik-Prüfung: Fenster nur, wenn gewählt (vorher immer an der Rückwand); Vorhänge nur bei Fenster/Glastür und nie in Nassräumen; Glastür/Balkontür hält den Weg frei; Wintergarten mit Glaswänden + Glasdach, eine/alle Seiten offen
- ☑ Wandgestaltung: Akustik-Lamellen, Hexagon-Paneele, englische Kassetten (90/120 cm mit hohem Sockel), Boiserie/Stuckrahmen, Nut & Feder; Tapeten Streifen, Barock/Damast, Art déco, Botanisch, Karo, Terrazzo – mit Kosten und Farb-Check
- ☑ 3D antippen: Wand → Farben/Paneele/Tapete/Fliesen; Boden → Muster/Farben/Foto; Decke oder Lampe → Farbe/Leuchte; Möbel → Ändern/Ähnliches
- ☑ Wohnung: Grundriss-Bild hinterlegen + Maßstab, Raumgröße ändern, Türen automatisch zwischen Räumen, Haustür, Fenster/Glastüren aus den Räumen, 3D Puppenhaus / von außen (Dach ab/auf) / Durchlaufen (nur durch Türen), Haus außen aus Grundriss. ☐ KI-Server: Grundriss-Bild automatisch in Räume, Türen, Fenster umwandeln; ☐ mehrere Etagen mit Treppe
- ☑ Anschlüsse & Leitungen automatisch aus der Planung (Strom/400 V, Wasser, Abwasser DN, Lüftung, TV-Leerrohr, LAN, Licht); Kücheninsel ohne/Koch-/Spülinsel → Leitungen im Boden; ohne Fenster → Lüftung Pflicht
- ☐ **KI-Server Foto → Objekt (Ablauf):** Foto (echt oder von anderer KI gestaltet) hochladen → Server-Bild-KI liefert JSON: Raumtyp, geschätzte Maße, Fenster/Türen, Objekte mit Art + Lage (z. B. „Insel mit Kochfeld“, „TV an Wand“) → App übernimmt es in den Raum, prüft mit den eigenen Regeln (platzieren/pruefen, Anschlüsse) → 3D → 4D-Bauablauf. Unsichere Erkennung (z. B. Insel mit/ohne Kochfeld) fragt die App kurz nach. Maße aus KI-Bildern sind geschätzt → einmal messen (Laser/Zollstock) bestätigen
- ☐ **Abo statt Bezahlen pro Anfrage:** KI-Funktionen im Abo enthalten mit fairem Monatskontingent (z. B. Basis: einige Foto-Analysen, Pro: viele, Profi/Handwerker: sehr viele), kein Preis pro Klick. Kosten intern pro Anfrage beobachten (Bild-Analyse grob Cent-Bereich, Bild-/Videoerzeugung deutlich teurer) → Videos sparsam/als Pro-Funktion. Ergebnisse speichern (gleiches Foto nicht doppelt analysieren), Warteschlange, Missbrauchsschutz
- ☑ Grundriss hochladen (PDF, Foto, Screenshot, Scan) mit automatischer Erkennung im Handy: Wände, Räume, Türen/Fenster, Raumnamen und m² (Texterkennung), Maßstab aus m²-Angaben oder einer eingetippten Wandlänge; Vorschau über dem Original; „Passt → 3D“ (direkt eingerichtet), „Im Plan korrigieren“ (Plan liegt unter der Skizze, Werkzeug „Wand löschen“), „Selbst nachzeichnen“. ☐ KI-Server-Weg vorbereitet (6a)
- ☑ Sprachbefehl als Gesprächsmodus: Mikrofon einmal antippen → hört dauerhaft zu, führt jeden Satz aus, kein Eintippen. Neue Befehle im 3D: Raumnamen, „nächster Raum“, „Abend“, „Tour“, „Video“, „Foto“, „Ideen“, „Möbel“, „Stil“, „Pläne“, „Schnitt“, „Rundgang“, „Kosten“, „Heizlast“, „Stopp“
- ☑ **Grundriss-Erkennung für Screenshots (v65):** Plan wird automatisch aus dem Screenshot ausgeschnitten (Statusleiste, Dark Mode, App-Ränder weg), kleine Bilder vergrößert, Umriss-Wände (Architekten-Stil, zwei Linien) werden geschlossen, Beschriftungen vor der Wandsuche ausradiert, Raumnamen wortgenau zugeordnet, dünnere Innenwände erkannt. Getestet: Handy-Screenshot (Dark Mode), Architekten-Umrisswände, kleines Immobilienportal-JPG mit farbigen Räumen, Bild/PDF
- ☑ **Reel-Video (v65):** „Video“ nimmt im Handy ein Hochformat-Reel (1080×1920) auf: Startkarte, harter Schnitt Raum für Raum mit Blende, langsamer Schwenk, Titelbalken „RAUM · m²“ + Stilname, Endkarte „Plan. Bau. Fertig.“ – kostenlos, kein Server. Neuer 3D-Stil „Minimal Space“ (hellgrau/warmweiß, große helle Fliese, Lichtvoute mit LED-Band)
- ☑ **Grundriss-Erkennung für Architekten-Screenshots (v66, getestet mit echtem Plan aus Adobe Acrobat):** farbige App-Knöpfe werden ignoriert; zweiter Durchgang schneidet nur das Gebäude aus (ohne Maßketten) und rechnet es in hoher Auflösung; schraffierte Wände; rote Wände = Neubau zählen, gelbe = Abbruch nicht; Texterkennung im Modus „verstreuter Text“; Auswahl des besten Versuchs danach, dass jede m²-Angabe in einem eigenen Raum liegt; neue Raumnamen (Geräteraum, Wintergarten, Zimmer, Abst.). ☐ Später (KI-Server, 6a): Türbögen/Treppen als Objekte erkennen, Abbruch/Neubau getrennt übernehmen
- ☑ **Garten (v66):** 4D-Film war auf Handys schwarz (Umgebungslicht aus dem Sonnenhimmel → auf Handy-GPUs unendlich) → jetzt Garten-HDRI + gedämpftes Umgebungslicht, echte Abendstimmung. 4 neue Stile nach Trends 2026: Wellness-Garten (Fasssauna, Badefass, Außendusche), Sommerküche & Feuerstelle (Lamellen-Pergola, Outdoor-Küche, Feuerschale mit Sitzkreis), Präriegarten (vielschichtige Gräser/Stauden, Splittmulch), Klimagarten/Schwammgarten (Regengarten-Mulde, Zisterne, Pflanzwand). Wünsche einzeln zuschaltbar: Pergola, Outdoor-Küche, Feuerstelle, Sauna, Badefass, Regengarten, Zisterne, Pflanzwand, Mit Hund – automatisch auf freie Plätze gesetzt, mit Kosten-Richtwerten und Hinweisen (Bauamt, Starkstrom, Abstand Feuer). ☐ Später: echte 3D-Pflanzenmodelle (CC0), Pflanzenlisten je Stil mit Standort/Winterhärte
- ☑ **Treppenplan einlesen (v67):** Hersteller-/Architekten-Treppenplan (PDF, Foto, Screenshot) im Treppen-Planer hochladen → Schriftfeld wird im Handy gelesen (Geschosshöhe, Deckenstärke, Steigungshöhe, Auftritt, Laufbreite, Neigung, Kopfhöhe, Stufenzahl) und sofort nach DIN 18065 geprüft. Getestet mit echtem Sonnemann-Plan. Dabei Absturz der Treppen-Seite behoben (Symbol-Funktion war überdeckt, trat bei Hinweisen mit Daumen-Knöpfen auf). ☐ Später: Lauflänge/Wendelung aus der Zeichnung selbst, Treppe direkt in den 3D-Grundriss setzen
- ☑ **4D-Filme flüssig (v68):** Programmierfehler behoben – jedes Bild wurde aus dem 3D in eine zweite Zeichenfläche kopiert (zwingt das Handy, auf den Grafikchip zu warten; gemessen 58 von 61 ms pro Bild im Garten-Film). Jetzt wird das 3D direkt gezeigt, Titel/Fortschritt liegen als durchsichtige Ebene darüber; kopiert wird nur noch beim „Als Video speichern“. Betrifft Raum-Film, Bau-4D, Garten-4D und Schichten-4D. Dazu Bildschärfe max. 1,5-fach, Garten-Schatten 1024 statt 2048, kleine Pflanzen ohne eigene Schatten. ☐ Später: Pflanzen als Instanzen bündeln, wenn Gärten sehr groß werden
- ☑ **Umbau: offen wohnen + bessere Erkennung (v69):** Wände werden nicht mehr aus dem Plan gelöscht (Räume/Namen/Möbel verrutschten), sondern als „abgerissen“ markiert – umkehrbar. Je Wand Einschätzung aus der gemessenen Wanddicke: Außenwand (nicht entfernen), ≥ 17 cm vermutlich tragend (3D mit Unterzug, Statiker), dünn = vermutlich nichttragend; Kosten-Richtwerte. Vorschläge „Küche öffnen“, „Wohnen/Essen/Küche offen“, „Offen inkl. Flur“, „Loft“ und „Eigene Idee: Räume antippen → verbinden“. Erkennung: Wände an Einmündungen geteilt (jedes Stück zwischen genau zwei Räumen), einzelne Striche ohne Anschluss (Türbögen, Möbel) entfernt, Texterkennung mit Schwarz-Weiß + 1,5-fach (liest jetzt HWR, Wintergarten, Wohnen, Essen, Küche, Flur), hochgeladene Pläne bekommen keine geratenen Raumnamen mehr. Getestet mit dem echten Architektenplan des Nutzers
- ☑ **Skizze & Rundgang (v70), Programmierfehler behoben:** (1) Skizze rastete in grobes 18er-Raster ein → über hochgeladenen Plänen 50–80 cm daneben; jetzt feines Raster über Plänen, Fangabstände passen sich dem Zoom an. (2) Zwei-Finger-Zoom (bis 6-fach) + Knöpfe ＋/−/Ganz, Striche/Schrift bleiben beim Zoomen fein. (3) Jede Änderung wird sofort gespeichert (vorher nur über „Speichern“). (4) 3D-Rundgang startete in der Raumecke 55 cm vor der Wand → jetzt mit Abstand und Blick in die Richtung mit der größten Sichtweite. (5) Sichtfeld im Hochformat seitlich ~66° statt 45° (Tunnelblick). (6) Ideen-Karten öffnen nach dem Hochladen nicht mehr von selbst und verdecken das Steuerkreuz nicht mehr
- ☑ **Nie mehr festhängen + Planungs-Chat (v71):** Nach dem Hochladen ist „Erkannt – weiter“ bzw. „Trotzdem weiter“ immer aktiv (vorher gesperrt ohne Räume/Maßstab): fehlende Außenwände werden ergänzt, Maßstab geschätzt. Texterkennung hat 30-s-Grenze + „Überspringen“. Fotos von Skizzen werden automatisch gerade ausgerichtet (bis ±6°), handgezeichnete Striche an Ecken verbunden. Wände werden auch an Kreuzungen geteilt (Kosten/Öffnen stimmen je Raumpaar). **Im 3D: „Sprechen“** – Sprachnachricht (Mikrofon gedrückt halten) oder Text: „Raum 3 ist die Küche“, „Küche und Wohnzimmer offen“, „Boden Fischgrät“, „Wände salbeigrün im Bad“, „Stil Japandi“, „Das Haus ist 10 Meter breit“, „Einrichten“, „Zeig das Bad“, „Was kostet das?“, „Wände wieder zu“. Öffnet sich nach dem Hochladen automatisch mit Vorschlägen. Spracherkennung des Browsers (Chrome/Android, kostenlos). Fehler behoben: Sprachbefehl stürzte bei Mini-Grundriss-Flächen ab („Was kostet das?“). ☐ Später kostenlos im Gerät: Sprachnachrichten-Dateien (z. B. aus WhatsApp, .ogg/.m4a) mit Whisper (Open Source, MIT) per transformers.js im Browser abschreiben – kein Server, ca. 40–80 MB Modell einmalig laden
- ☑ **Eingabeleiste wie in der Claude-App (v72):** immer sichtbar unten – schon auf der Vorschau nach dem Hochladen und im 3D: Feld „Sag oder schreib, was du ändern willst …“, Mikrofon (gedrückt halten = Sprachnachricht), Senden-Pfeil, runder Gesprächsmodus-Knopf (einmal antippen → hört zu, antwortet per Stimme, hört weiter zu; „Stopp“ beendet). Auf der Vorschau Gesagtes wird gemerkt, der Plan öffnet sich im 3D und es wird dort ausgeführt. Mehrfach vorkommende Raumnamen (z. B. drei „Flur“) → nur der Raum zwischen den anderen genannten Räumen. Alte Schwebeknöpfe auf diesen Seiten ausgeblendet
- ☑ **„Wände zu nah, Raum nicht sichtbar“ behoben (v73):** Ursache – das 3D füllt den ganzen Bildschirm, aber die untere Hälfte ist von Raumleiste/Knöpfen/Eingabeleiste verdeckt; die Kamera-Bildmitte (Horizont, Boden, Möbel) lag genau dahinter → man sah nur Decke und obere Wände. Jetzt wird die Bildmitte in die Mitte des sichtbaren Bereichs verschoben (gilt für Rundgang, Schnitt, Übersicht). Nach dem Hochladen startet die App in der Übersicht (ganzes Haus), Rundgang startet im Wohnzimmer wie ein Immobilienfoto: nahe einer Ecke, Blick quer durch den Raum, nicht vor Möbeln/unter der Leuchte. Räume ohne passende Designer-Variante (z. B. kleines Wohnzimmer 3,2 × 3,7 m) bekommen eine Grundausstattung statt leer zu bleiben. Fehler: „Couchtisch“ wurde als Sofa-Modell angezeigt, „Barock…“ als Stuhl – Namensregeln korrigiert
- ☑ **„Alles weiß“ behoben + Klar-Ansicht (v74):** Hauptursache gefunden: kostenlose Beispiel-3D-Modelle (Pflanze/Vase aus den Khronos-Samples) brachten eigene Studiolichter („Key_Light“, ~100× zu stark) mit → Wände brannten reinweiß aus. Lichter/Kameras werden jetzt beim Laden aus jedem Modell entfernt (gilt für alle 3D-Ansichten). Neue **Klar-Ansicht** (Standard, „Konturen an/aus“): dunkle Kanten wie SketchUp als dünne 3D-Leisten (auf Handys sichtbar, ein Objekt = flüssig), dunkle Tür-/Fensterrahmen, Holz-Türblätter, blau getöntes Glas, dunkle Sockelleisten, Wände leicht getönt, weiches Tageslicht im Rundgang (keine harte Sonne innen) + schwaches Seitenlicht, damit jede Wandrichtung anders schattiert ist; Schilder „Tür/Fenster/Durchgang“; Werkzeugleiste einklappbar („Einklappen ▾“) für mehr Sicht. Weitere Fehler: Möbel-Platzierung überschrieb Modell-Markierungen (Drahtgitter um Sofa), Decke warf keinen Schatten, Pendelleuchten auf Augenhöhe zu hell
- ☑ **Raumansicht zurück (v75), Ursache „nur Wände, nur eine Ecke“:** Beim Vollbild-Umbau wurde die frühere Puppenhaus-Ansicht „von oben“ (wie bis ~v55) stillschweigend auf den Rundgang umgeleitet – dort ist man auf Augenhöhe zwischen Wänden, Zoomen ist dort nicht möglich. Jetzt: neue **Raumansicht** (Knopf „Raum“, Standard beim Öffnen nach Hochladen/Projekt/Beispiel/Skizze): schräg von oben auf den gewählten Raum (zuerst Wohnzimmer), Wände zwischen Kamera und Raum werden automatisch ausgeblendet (samt Türen, Sockeln, Kanten), drehen/zoomen mit den Fingern, Raum unten antippen = hinfliegen. Ablauf: Raum → „Rundgang“ zum Hineingehen; im Rundgang zwei Finger zusammenziehen = zurück in die Raumansicht. „Schnitt“ heißt jetzt „Übersicht“, Raumkarte hat „Raum ansehen“

### v76 (Maßstab-Prüfung, Raum/Wand antippen, Träger-Check)
- Maßstab nur aus Räumen mit genau einer m²-Angabe, Ausreißer (±20 %) verworfen; Gegenprobe über Außenwanddicke (14–80 cm), sonst Maßstab aus 36,5 cm Außenwand statt 14-m²-Schätzung.
- Vorschau zeigt pro Raum „erkannt vs. Plan“ (grün/gelb/rot) – zeigt zusammengelegte Räume sofort.
- 3D: Raum antippen → hineinzoomen + Auswahl (Möbel, Gestalten, Wand öffnen, Hineingehen).
- Wand antippen → Beibehalten / Farbe & Material / Abreißen; nach Abriss Ergebnis: Zwischenwand (<17 cm) kein Träger, tragend: Spannweite, Trägerlänge (+2×25 cm Auflager), Kosten, Statiker-Hinweis, Unterzug im 3D.
- Kein Server, keine Kosten pro Kunde – alles im Gerät.

### v77 (echte Maße aus den Maßketten)
- Wie in Fachliteratur und Planer-Programmen (Maßzahlen per Texterkennung lesen, den Maßlinien zuordnen): Die App liest die Maßketten außen am Plan (oben, unten, links, rechts; seitliche Zahlen werden dafür gedreht), nur Ziffern, im Handy mit Tesseract (kostenlos, kein Server).
- Maßstab: Zwei benachbarte Kettenmaße a, b liegen mit ihren Mitten (a + b) / 2 auseinander → viele Schätzungen, Konsens (±5 %); Feinabgleich über das Gesamtmaß (z. B. 10,25 m = Außenkante). Vorrang vor m²-Angaben.
- m²-Angaben werden jetzt mit der lichten Fläche verglichen (ohne halbe Wände) – vorher wurde bis Wandmitte gerechnet, dadurch alles ca. 6–8 % zu klein.
- Falsche Trennwände: Ist ein Raum mit m²-Angabe viel kleiner erkannt und ergänzt ihn ein unbeschrifteter Nachbar genau (±10 %), wird nur das Wandstück dazwischen entfernt (an den Kreuzungen geschnitten).
- Vorschau zeigt „Echte Maße: N Kettenmaße, Haus außen B × T m (Plan: …)“ und je Raum Länge × Breite; 3D zeigt die lichte Fläche wie im Plan.
- Test mit dem Plan des Nutzers: Haus 10,25 m (Plan 10,25 m), Wohnzimmer 21,8 m² (Plan 21,23), Esszimmer 13,1 (12,89), Wintergarten 12,9 (13,53). ☐ Offen: Flur/Zimmer/Küche unten werden noch zusammengelegt (Wände mit Türöffnungen), Hauswirtschaft zu klein – später Kettenmaße auch als Wandpositionen nutzen (Wände an Kettenstriche ausrichten) oder KI-Server (6b).
