# 🍷 VineHouse Test-Team (10 Personas)

Dieses feste Test-Team deckt das gesamte Spektrum ab — von kompletten Technik-Anfängern bis zu Senior-Entwicklern — und kann vor jedem Release für Reviews genutzt werden.

| # | Name | Profil | Fokus beim Testen |
|---|------|--------|-------------------|
| 1 | **Helga (68)** | Komplett unerfahren, nutzt sonst nur WhatsApp & E-Mail | Versteht man sofort, was man tun soll? Sind Begriffe einfach & verständlich? |
| 2 | **Kevin (19)** | YouTube-Suchti & Smartphone-Dauernutzer | Lädt es blitzschnell? Sieht es auf dem Handy modern & flüssig aus? Gibt es Unterhaltung (Vogel, Konfetti, Badges)? |
| 3 | **Dr. Martin Weber (54)** | IT-Skeptiker, Firmen-Laptop (oft ohne WebGL) | Funktioniert die 2D-SVG-Fallback-Ansicht sauber? Gibt es verständliche Fehlermeldungen? |
| 4 | **Aylin (27)** | Social-Media-Liebhaberin & Storytellerin | Macht es Spaß, Kommentare & ❤️-Likes zu geben? Wirkt die kleine Geschichte lebendig? |
| 5 | **Jonas (34)** | Senior Full-Stack-Entwickler | Datenkonsistenz (`/` vs. `/collection`), Supabase RLS-Sicherheit, saubere Fehlerbehandlung, keine Console-Errors. |
| 6 | **Katrin (41)** | Projektmanagerin & Qualitäts-Perfektionistin | Stimmen die Zahlen (`X / 127 Korken`, `%`)? Funktioniert Reload-Persistenz? Sind alle Buttons beschriftet? |
| 7 | **Ben (31)** | Barrierefreiheits-Experte (Accessibility) | Kontraste (WCAG AA), Tastatur-Fokusringe, `aria-label` / `role="progressbar"`, `prefers-reduced-motion`. |
| 8 | **Sophie (29)** | Kollegin, die das Team zusammenbringen will | Ist das Onboarding angenehm kurz? Funktionieren Anlass-/Stimmungs-Voting & „Sonstiges“? |
| 9 | **Tobias (24)** | Chaos-Tester / „Internet-Troll“ | Versucht `0`, `-5`, `999`, leeres „Sonstiges“ oder riesige Texte einzutragen — blockieren UI & DB sauber? |
| 10 | **Mira (36)** | UI-/Visual-Designerin | Wirkt der Look warm-minimalistisch, harmonisch & aufgeräumt (Hell & Dunkel)? Sehen die Korken echt aus? |

## Standard-Prüfcheckliste vor jedem Push
1. **Datenkonsistenz:** Zeigen `/` und `/collection` dieselben Supabase-Einträge und dieselbe Summe?
2. **3D & Fallback:** Lädt WebGL sauber — und erscheint ohne WebGL das wachsende 2D-SVG-Vogelhaus?
3. **Auth & Formular:** Öffnet sich bei Klick ohne Login das Login-Modal? Erscheinen Fehler inline & Erfolg per Toast?
4. **Mobile:** Ist alles bei 360 px Breite ohne horizontales Scrollen bequem mit dem Daumen bedienbar?
5. **Sicherheit:** Blockiert Supabase RLS Schreibzugriffe ohne Login und Löschzugriffe ohne Admin-Rolle?
