# CorkNest 🐦

Eine interaktive Vollstack-Webapplikation, mit der Nutzer:innen ein Vogelhaus aus recycelten Weinkorken **prozedural in 3D** konfigurieren und ihre eigene Korken-Sammlung („Mein Weinkeller“) verwalten können.

## Stack-Entscheidung (Option A)

- **Next.js 15 (App Router) + React 19 + TypeScript (strict)** — Vollstack in einem Repository, einfaches Deployment auf Vercel.
- **Tailwind CSS 4** — Modernes Utility-CSS mit nativer Dark-Mode-Unterstützung (`light` / `dark` / `system`).
- **Three.js + React Three Fiber + Drei** — Live-Generierung jedes einzelnen Weinkorkens (`CylinderGeometry`, Ø 1,9 cm × 4,5 cm) mit prozeduraler Canvas-Kork-Textur.
- **Prisma + SQLite (Dev) / PostgreSQL (Prod)** — Sofort lauffähig ohne externe DB, über `docker-compose.yml` einfach auf PostgreSQL umstellbar.
- **Sichere Session-Auth** — `bcryptjs`, SHA-256 gehashte Session- & Einmal-Reset-Tokens, CSRF-Origin-Prüfung, Login-Rate-Limiting, serverseitige Session-Invalidierung bei Passwortänderung und Audit-Log.

## Rollen & Berechtigungen

- **`user`**: Kann sich per E-Mail registrieren, eigene Korken zum Weinkeller hinzufügen, den 3D-Konfigurator nutzen, Designs teilen/exportieren und das eigene Profil verwalten.
- **`admin`**: Hat zusätzlich Zugriff auf `/admin/users` (Suche, Filter, Paginierung, Rollenwechsel, Deaktivierung, Soft-Delete, Audit-Log) und ist der **einzige**, der bestehende Korken-Einträge verändern oder löschen darf.

## Schnellstart (Lokal)

```bash
npm install --legacy-peer-deps
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Die App startet unter `http://localhost:3000`.

### Standard-Admin-Zugang (aus Seed)

- **E-Mail:** `admin@corknest.de`
- **Passwort:** `ChangeMe123!`

*(Bitte in `.env` für produktive Umgebungen unbedingt ändern!)*

## PostgreSQL mit Docker (optional)

```bash
docker compose up -d
```

Danach in `.env` die `DATABASE_URL` auf PostgreSQL umstellen und `npx prisma db push` ausführen.

## Tests & Qualitätssicherung

```bash
npm test         # Vitest Unit-Tests (prozeduraler 3D-Generator)
npm run typecheck # TypeScript strict check
npm run build    # Produktions-Build
```
