# be_prepared

🇬🇧 [English](#-english) · 🇵🇱 [Polski](#-polski)

---

# 🇬🇧 English

A mobile app for organizing your household supplies for a crisis: food and water stock, first-aid kit, evacuation backpack and preparedness checklists. Everything is stored **locally on the device** (SQLite) – no account and no internet connection required. The user interface is in Polish.

> **Project status:** work in progress. All views (Dashboard, Inventory, Checklists, Shopping, Products) work; further improvements are planned.

## Features

- **Products** – a dictionary of items (name, optional package size and unit, e.g. `500 g`, `1.5 l`). Product names are unique.
- **Inventory (Zapasy)** – physical items you actually own, each linked to a product, with:
  - quantity,
  - location: **Warehouse** (`WAREHOUSE`, "Zapasy"), **First-aid kit** (`MEDKIT`, "Apteczka") or **Evacuation backpack** (`BACKPACK`, "Plecak Ewakuacyjny"),
  - expiration date (optional – items without one are shown as "Bez terminu ważności"),
  - optional planned use date with a reminder (time + custom text) and a comment.

  Items of the same product are grouped into batches; **"Use 1"** takes from the batch that expires first (FIFO), and used-up items can go to the shopping list. Inventory can be searched by product name.
- **Checklists** – named lists of target items (product + quantity) describing what you *should* have, e.g. a 72-hour backpack. Each list has a location; progress counts only **non-expired** stock from that location. Lists can be created from **templates** based on the Civil Defense guide (quantities scaled to the number of people) or duplicated, and a missing item can be added to inventory in one tap.
- **Shopping (Zakupy)** – a shopping list made of checklist shortages (calculated live) and used-up items to buy again; items can be checked off, shared as text, or added straight to inventory.
- **Notifications** – local notifications scheduled automatically:
  - an expiry warning 1, 7 or 30 days before expiration at 9:00 (chosen per item),
  - a reminder on the planned use date, with your own text,
  - a periodic digest of expired and soon-to-expire items (weekly, every 2 weeks, monthly or off).
- **Dashboard (Pulpit)** – status card (expired / expiring within 30 days), the nearest expiration dates, item counts per location and checklist readiness.
- **Onboarding** – a short introduction to the app, available any time from the header.
- **Light / dark theme** – follows the system or a manual choice.

### Terminology

| Term in UI | Meaning | Table |
|---|---|---|
| **Produkt** (Product) | Dictionary entry | `products` |
| **Zapas** (Stock item) | Physical item in storage | `resources` |

## Tech stack

- [Expo](https://expo.dev) SDK 54, React Native 0.81 (New Architecture), React 19, TypeScript
- [expo-router](https://docs.expo.dev/router/introduction/) 6 – file-based routing
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) 16 – local database `prepper.db`
- [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) – local scheduled notifications
- `@react-native-community/datetimepicker`, `moment`
- Development build (`expo-dev-client`) and [EAS](https://docs.expo.dev/eas/) (`eas.json`)

## Getting started

### Requirements

- Node.js (LTS) and npm
- Android Studio / Xcode, or an EAS account for cloud builds
- A **development build** is required (the app uses native modules via `expo-dev-client`; Expo Go is not sufficient for notifications)

### Install and run

```bash
npm install

# build and install the development client on a device/emulator
npx expo run:android      # or: npx expo run:ios
# or in the cloud:
eas build --profile development --platform android

# start the dev server
npx expo start
```

### Useful commands

| Command | Description |
|---|---|
| `npx expo start` | Development server |
| `npm run android` / `npm run ios` | Native build and run |
| `npm run web` | Web preview (limited – no native modules) |
| `npx tsc --noEmit` | Type check (there are no tests or linter yet) |

### EAS build profiles

`development` (dev client, internal distribution), `preview` (internal distribution), `production` (auto-increment version).

## Project structure

```
app/                      Routing only – route files re-export screens
  _layout.tsx             SQLiteProvider + Stack ("products" opens as a modal)
  (tabs)/_layout.tsx      Tabs: Dashboard, Inventory, Checklists, Shopping
  checklist/[id].tsx      Checklist details
src/
  components/
    dashboard/ inventory/ checklists/ shopping/ products/   Screens and modals per view
    reusable/             Shared components (AppModal, AppButton, FormField, ProductSelect, …)
  db/
    database.ts           Schema + migrations
    dbTypes.ts            UI types (X) and database types (DB_X), placementMap
    dbUtils.ts            DB ↔ UI mapping
    *Service.ts           SQL queries (product, resource, checklist, shopping)
  services/
    notificationService.ts  Notification scheduling (ids: exp_<id>, rem_<id>, digest_<n>)
  constants/theme.ts      Colour palettes (light/dark), makeStyles, useTheme
  constants/utils.ts      Date formatting, number validation, shared helpers
  constants/checklistTemplates.ts  Checklist templates
  hooks/common.ts         useTimeout, useDebounce
```

## Data model

SQLite database `prepper.db`, migrations tracked with `PRAGMA user_version` (currently **v5**).

- `products` – `id`, `name` (unique), `size`, `unit`
- `resources` – `id`, `id_product` → products, `placement`, `ammount`, `expiration`, `exp_remind_days`, `use_by`, `remind`, `remind_text`, `comment`
- `checklists` – `id`, `name`, `description`, `placement`
- `checklist_items` – `id`, `id_checklist` → checklists, `id_product` → products, `placement`, `ammount`
- `shopping_items` – `id`, `id_product` → products, `placement`, `ammount`, `created_at` (used-up items only; checklist shortages are calculated)

Dates are stored as `YYYY-MM-DD` (expiration, planned use) and `YYYY-MM-DDTHH:mm` (reminder). An item without an expiration date uses the placeholder `9999-12-31` (`NO_EXPIRATION`). Settings (theme, digest frequency) are kept in `expo-sqlite/kv-store`.

## Conventions

- SQL queries live in `src/db/*Service.ts`, never in components.
- Schema changes are added only as a **new migration** in `initializeDatabase`; existing migrations are never modified.
- The column `ammount` (sic) is part of the schema – do not rename it.
- Show location names from `placementMap`, not the raw keys.

## Sources

The checklist templates (items and quantities per person) are based on the guide **"Przygotuj się na kryzys! Twoja samodzielność to twoje bezpieczeństwo"** by [Civil Defense](https://civildefense.pl/) ([PDF](https://civildefense.pl/wp-content/uploads/2025/04/PORADNIK_CIVIL_DEFENSE-PLIK.pdf)). The app credits the guide and links to it in the template picker and on the checklist list. The guide is not included in this repository. This project is not affiliated with or endorsed by Civil Defense.

## License

[PolyForm Strict 1.0.0](LICENSE.md) – source-available, **noncommercial use only**. Redistribution, modification and derivative works are not permitted. Copyright (c) 2026 Michał Sawiak (Kaivas03).

The license covers this project's code. The Civil Defense guide remains the property of its authors and is not covered by it.

---

# 🇵🇱 Polski

Mobilna aplikacja do organizowania domowych zapasów na wypadek kryzysu: żywność i woda, apteczka, plecak ewakuacyjny oraz checklisty przygotowania. Wszystkie dane są przechowywane **lokalnie na urządzeniu** (SQLite) – nie wymaga konta ani internetu. Interfejs użytkownika jest w całości po polsku.

> **Status projektu:** w trakcie rozwoju. Wszystkie widoki (Pulpit, Zapasy, Checklisty, Zakupy, Produkty) działają; planowane są kolejne ulepszenia.

## Funkcje

- **Produkty** – słownik pozycji (nazwa, opcjonalnie rozmiar opakowania i jednostka, np. `500 g`, `1,5 l`). Nazwy produktów są unikalne.
- **Zapasy** – fizyczne pozycje, które faktycznie posiadasz, powiązane z produktem, wraz z:
  - ilością,
  - lokalizacją: **Zapasy** (`WAREHOUSE`), **Apteczka** (`MEDKIT`) lub **Plecak Ewakuacyjny** (`BACKPACK`),
  - datą ważności (opcjonalną – zapas bez terminu pokazywany jest jako „Bez terminu ważności”),
  - opcjonalną planowaną datą zużycia z przypomnieniem (godzina + własna treść) i komentarzem.

  Zapasy tego samego produktu grupowane są w partie; **„Zużyj 1”** zdejmuje z partii o najbliższym terminie (FIFO), a zużyte zapasy można dodać do listy zakupów. Zapasy można wyszukiwać po nazwie produktu.
- **Checklisty** – nazwane listy docelowych pozycji (produkt + ilość), opisujące co *powinieneś* mieć, np. plecak na 72 godziny. Każda lista ma lokalizację; postęp liczony jest tylko z **ważnych** zapasów z tej lokalizacji. Listę można utworzyć z **szablonu** opartego na poradniku Civil Defense (ilości przeliczane na liczbę osób) albo zduplikować, a brakującą pozycję dodać do zapasów jednym dotknięciem.
- **Zakupy** – lista zakupów złożona z braków z checklist (wyliczanych na bieżąco) i zużytych zapasów do odkupienia; pozycje można odhaczać, udostępnić jako tekst albo od razu dodać do zapasów.
- **Powiadomienia** – lokalne powiadomienia planowane automatycznie:
  - ostrzeżenie o końcu ważności 1, 7 lub 30 dni przed terminem o 9:00 (do wyboru dla każdego zapasu),
  - przypomnienie w dniu planowanego zużycia, z własną treścią,
  - okresowe podsumowanie zapasów po terminie i tracących ważność (co tydzień, co 2 tygodnie, co miesiąc albo wyłączone).
- **Pulpit** – karta statusu (po terminie / traci ważność w ciągu 30 dni), najbliższe terminy, liczniki zapasów w lokalizacjach i gotowość checklist.
- **Wprowadzenie** – krótki przewodnik po aplikacji, dostępny w każdej chwili z nagłówka.
- **Motyw jasny / ciemny** – wg ustawień systemu albo wyboru użytkownika.

### Terminologia

| Pojęcie w UI | Znaczenie | Tabela |
|---|---|---|
| **Produkt** | Pozycja słownika | `products` |
| **Zapas** | Fizyczna pozycja w magazynie | `resources` |

## Stos technologiczny

- [Expo](https://expo.dev) SDK 54, React Native 0.81 (Nowa Architektura), React 19, TypeScript
- [expo-router](https://docs.expo.dev/router/introduction/) 6 – routing plikowy
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) 16 – lokalna baza `prepper.db`
- [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) – lokalne powiadomienia
- `@react-native-community/datetimepicker`, `moment`
- Development build (`expo-dev-client`) oraz [EAS](https://docs.expo.dev/eas/) (`eas.json`)

## Uruchomienie

### Wymagania

- Node.js (LTS) i npm
- Android Studio / Xcode albo konto EAS do budowania w chmurze
- Wymagany jest **development build** (aplikacja używa modułów natywnych przez `expo-dev-client`; Expo Go nie wystarczy m.in. do powiadomień)

### Instalacja i start

```bash
npm install

# zbuduj i zainstaluj development client na urządzeniu/emulatorze
npx expo run:android      # lub: npx expo run:ios
# albo w chmurze:
eas build --profile development --platform android

# uruchom serwer deweloperski
npx expo start
```

### Przydatne komendy

| Komenda | Opis |
|---|---|
| `npx expo start` | Serwer deweloperski |
| `npm run android` / `npm run ios` | Budowa i uruchomienie natywne |
| `npm run web` | Podgląd w przeglądarce (ograniczony – brak modułów natywnych) |
| `npx tsc --noEmit` | Sprawdzenie typów (brak testów i lintera) |

### Profile budowania EAS

`development` (dev client, dystrybucja wewnętrzna), `preview` (dystrybucja wewnętrzna), `production` (automatyczne zwiększanie wersji).

## Struktura projektu

```
app/                      Wyłącznie routing – pliki tras re-eksportują ekrany
  _layout.tsx             SQLiteProvider + Stack („products” jako modal)
  (tabs)/_layout.tsx      Zakładki: Pulpit, Zapasy, Checklisty, Zakupy
  checklist/[id].tsx      Szczegóły checklisty
src/
  components/
    dashboard/ inventory/ checklists/ shopping/ products/   Ekrany i modale danego widoku
    reusable/             Komponenty współdzielone (AppModal, AppButton, FormField, ProductSelect, …)
  db/
    database.ts           Schemat + migracje
    dbTypes.ts            Typy UI (X) i bazodanowe (DB_X), placementMap
    dbUtils.ts            Mapowanie DB ↔ UI
    *Service.ts           Zapytania SQL (product, resource, checklist, shopping)
  services/
    notificationService.ts  Planowanie powiadomień (id: exp_<id>, rem_<id>, digest_<n>)
  constants/theme.ts      Palety kolorów (jasna/ciemna), makeStyles, useTheme
  constants/utils.ts      Formatowanie dat, walidacja liczb, wspólne helpery
  constants/checklistTemplates.ts  Szablony checklist
  hooks/common.ts         useTimeout, useDebounce
```

## Model danych

Baza SQLite `prepper.db`, migracje śledzone przez `PRAGMA user_version` (obecnie **v5**).

- `products` – `id`, `name` (unikalna), `size`, `unit`
- `resources` – `id`, `id_product` → products, `placement`, `ammount`, `expiration`, `exp_remind_days`, `use_by`, `remind`, `remind_text`, `comment`
- `checklists` – `id`, `name`, `description`, `placement`
- `checklist_items` – `id`, `id_checklist` → checklists, `id_product` → products, `placement`, `ammount`
- `shopping_items` – `id`, `id_product` → products, `placement`, `ammount`, `created_at` (tylko zużyte zapasy; braki z checklist są wyliczane)

Daty zapisujemy jako `YYYY-MM-DD` (ważność, planowane zużycie) i `YYYY-MM-DDTHH:mm` (przypomnienie). Zapas bez terminu ważności ma umowną datę `9999-12-31` (`NO_EXPIRATION`). Ustawienia (motyw, częstotliwość podsumowania) są w `expo-sqlite/kv-store`.

## Konwencje

- Zapytania SQL trzymamy w `src/db/*Service.ts`, nie w komponentach.
- Zmiany schematu tylko jako **nowa migracja** w `initializeDatabase`; istniejących migracji nie modyfikujemy.
- Kolumna `ammount` (literówka) jest częścią schematu – nie zmieniamy jej nazwy.
- W UI pokazujemy nazwy lokalizacji z `placementMap`, a nie klucze.

## Źródła

Szablony checklist (pozycje i ilości na osobę) powstały na podstawie poradnika **„Przygotuj się na kryzys! Twoja samodzielność to twoje bezpieczeństwo”** przygotowanego przez [Civil Defense](https://civildefense.pl/) ([PDF](https://civildefense.pl/wp-content/uploads/2025/04/PORADNIK_CIVIL_DEFENSE-PLIK.pdf)). Aplikacja podaje źródło i linkuje do poradnika w oknie wyboru szablonu oraz na liście checklist. Poradnik nie jest częścią repozytorium. Projekt nie jest powiązany z Civil Defense ani przez nią wspierany.

## Licencja

[PolyForm Strict 1.0.0](LICENSE.md) – kod udostępniony do wglądu, **wyłącznie do użytku niekomercyjnego**. Rozpowszechnianie, modyfikowanie i tworzenie utworów zależnych są niedozwolone. Copyright (c) 2026 Michał Sawiak (Kaivas03).

Licencja obejmuje kod projektu. Poradnik Civil Defense pozostaje własnością jego autorów i nie jest nią objęty.
