# be_prepared

🇬🇧 [English](#-english) · 🇵🇱 [Polski](#-polski)

---

# 🇬🇧 English

A mobile app for organizing your household supplies for a crisis: food and water stock, first-aid kit, evacuation backpack and preparedness checklists. Everything is stored **locally on the device** (SQLite) – no account and no internet connection required. The user interface is in Polish.

> **Project status:** work in progress. All views (Dashboard, Inventory, Checklists, Products) work; next steps are in the [Roadmap](#roadmap).

## Features

- **Products** – a dictionary of items (name, optional package size and unit, e.g. `500 g`, `1.5 l`). Product names are unique.
- **Inventory (Zapasy)** – physical items you actually own, each linked to a product, with:
  - quantity,
  - location: **Warehouse** (`WAREHOUSE`, "Zapasy"), **First-aid kit** (`MEDKIT`, "Apteczka") or **Evacuation backpack** (`BACKPACK`, "Plecak Ewakuacyjny"),
  - expiration date,
  - optional custom reminder (date/time + text) and a comment.
- **Checklists** – named lists of target items (product + quantity) describing what you *should* have, e.g. a 72-hour backpack. Each list has a location; progress counts only **non-expired** stock from that location. Lists can be duplicated, and a missing item can be added to inventory in one tap.
- **Notifications** – local notifications scheduled automatically:
  - an expiry warning the day before expiration at 9:00,
  - a custom reminder with your own text at the chosen time.
- **Dashboard (Pulpit)** – status card (expired / expiring within 30 days), the nearest expiration dates, item counts per location and checklist readiness.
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
  (tabs)/_layout.tsx      Tabs: Dashboard, Inventory, Checklists
  checklist/[id].tsx      Checklist details
src/
  components/
    dashboard/ inventory/ checklists/ products/   Screens and modals per view
    reusable/             Shared components (AppModal, AppButton, FormField, ProductSelect, …)
  db/
    database.ts           Schema + migrations
    dbTypes.ts            UI types (X) and database types (DB_X), placementMap
    dbUtils.ts            DB ↔ UI mapping
    *Service.ts           SQL queries (product, resource, checklist)
  services/
    notificationService.ts  Notification scheduling (ids: exp_<id>, rem_<id>)
  constants/theme.ts      Colour palettes (light/dark), makeStyles, useTheme
  constants/utils.ts      Date formatting, number validation, shared helpers
  hooks/common.ts         useTimeout, useDebounce
docs/IMPROVEMENTS.md      Improvement plan per view
```

## Data model

SQLite database `prepper.db`, migrations tracked with `PRAGMA user_version` (currently **v3**).

- `products` – `id`, `name` (unique), `size`, `unit`
- `resources` – `id`, `id_product` → products, `placement`, `ammount`, `expiration`, `remind`, `remind_text`, `comment`
- `checklists` – `id`, `name`, `description`, `placement`
- `checklist_items` – `id`, `id_checklist` → checklists, `id_product` → products, `placement`, `ammount`

Dates are stored as `YYYY-MM-DD` (expiration) and `YYYY-MM-DDTHH:mm` (reminder).

## Conventions

- SQL queries live in `src/db/*Service.ts`, never in components.
- Schema changes are added only as a **new migration** in `initializeDatabase`; existing migrations are never modified.
- The column `ammount` (sic) is part of the schema – do not rename it.
- Show location names from `placementMap`, not the raw keys.

## Roadmap

The improvement plan (expiry reminders with lead time, planned use-by date, periodic expiry digest, backlog ideas) is in [`docs/IMPROVEMENTS.md`](docs/IMPROVEMENTS.md).

## License

[MIT](LICENSE)

---

# 🇵🇱 Polski

Mobilna aplikacja do organizowania domowych zapasów na wypadek kryzysu: żywność i woda, apteczka, plecak ewakuacyjny oraz checklisty przygotowania. Wszystkie dane są przechowywane **lokalnie na urządzeniu** (SQLite) – nie wymaga konta ani internetu. Interfejs użytkownika jest w całości po polsku.

> **Status projektu:** w trakcie rozwoju. Wszystkie widoki (Pulpit, Zapasy, Checklisty, Produkty) działają; kolejne kroki – zobacz [Plan rozwoju](#plan-rozwoju).

## Funkcje

- **Produkty** – słownik pozycji (nazwa, opcjonalnie rozmiar opakowania i jednostka, np. `500 g`, `1,5 l`). Nazwy produktów są unikalne.
- **Zapasy** – fizyczne pozycje, które faktycznie posiadasz, powiązane z produktem, wraz z:
  - ilością,
  - lokalizacją: **Zapasy** (`WAREHOUSE`), **Apteczka** (`MEDKIT`) lub **Plecak Ewakuacyjny** (`BACKPACK`),
  - datą ważności,
  - opcjonalnym własnym przypomnieniem (data/godzina + treść) i komentarzem.
- **Checklisty** – nazwane listy docelowych pozycji (produkt + ilość), opisujące co *powinieneś* mieć, np. plecak na 72 godziny. Każda lista ma lokalizację; postęp liczony jest tylko z **ważnych** zapasów z tej lokalizacji. Listę można zduplikować, a brakującą pozycję dodać do zapasów jednym dotknięciem.
- **Powiadomienia** – lokalne powiadomienia planowane automatycznie:
  - ostrzeżenie o końcu ważności dzień wcześniej o 9:00,
  - własne przypomnienie z dowolnym tekstem o wybranej porze.
- **Pulpit** – karta statusu (po terminie / traci ważność w ciągu 30 dni), najbliższe terminy, liczniki zapasów w lokalizacjach i gotowość checklist.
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
  (tabs)/_layout.tsx      Zakładki: Pulpit, Zapasy, Checklisty
  checklist/[id].tsx      Szczegóły checklisty
src/
  components/
    dashboard/ inventory/ checklists/ products/   Ekrany i modale danego widoku
    reusable/             Komponenty współdzielone (AppModal, AppButton, FormField, ProductSelect, …)
  db/
    database.ts           Schemat + migracje
    dbTypes.ts            Typy UI (X) i bazodanowe (DB_X), placementMap
    dbUtils.ts            Mapowanie DB ↔ UI
    *Service.ts           Zapytania SQL (product, resource, checklist)
  services/
    notificationService.ts  Planowanie powiadomień (id: exp_<id>, rem_<id>)
  constants/theme.ts      Palety kolorów (jasna/ciemna), makeStyles, useTheme
  constants/utils.ts      Formatowanie dat, walidacja liczb, wspólne helpery
  hooks/common.ts         useTimeout, useDebounce
docs/IMPROVEMENTS.md      Plan ulepszeń poszczególnych widoków
```

## Model danych

Baza SQLite `prepper.db`, migracje śledzone przez `PRAGMA user_version` (obecnie **v3**).

- `products` – `id`, `name` (unikalna), `size`, `unit`
- `resources` – `id`, `id_product` → products, `placement`, `ammount`, `expiration`, `remind`, `remind_text`, `comment`
- `checklists` – `id`, `name`, `description`, `placement`
- `checklist_items` – `id`, `id_checklist` → checklists, `id_product` → products, `placement`, `ammount`

Daty zapisujemy jako `YYYY-MM-DD` (ważność) i `YYYY-MM-DDTHH:mm` (przypomnienie).

## Konwencje

- Zapytania SQL trzymamy w `src/db/*Service.ts`, nie w komponentach.
- Zmiany schematu tylko jako **nowa migracja** w `initializeDatabase`; istniejących migracji nie modyfikujemy.
- Kolumna `ammount` (literówka) jest częścią schematu – nie zmieniamy jej nazwy.
- W UI pokazujemy nazwy lokalizacji z `placementMap`, a nie klucze.

## Plan rozwoju

Plan ulepszeń (przypomnienia o ważności z wyprzedzeniem, planowana data zużycia, okresowe podsumowanie terminów, backlog pomysłów) znajduje się w [`docs/IMPROVEMENTS.md`](docs/IMPROVEMENTS.md).

## Licencja

[MIT](LICENSE)
