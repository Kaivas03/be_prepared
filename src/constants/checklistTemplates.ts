import { Placement } from "../db/dbTypes";

/**
 * Pozycja szablonu. Ilość = `fixed` (na gospodarstwo) + `perPerson` × liczba
 * osób, zaokrąglona w górę. Produkt dopasowywany po nazwie do słownika;
 * brakujący tworzony z `size` / `unit`.
 */
export type ChecklistTemplateItem = {
  name: string;
  size?: number;
  unit?: string;
  fixed?: number;
  perPerson?: number;
};

export type ChecklistTemplate = {
  id: string;
  name: string;
  description: string;
  placement: Placement;
  items: ChecklistTemplateItem[];
};

/**
 * Źródło szablonów – poradnik Civil Defense. Pokazywany w widoku szablonów
 * (`CivilDefenseGuide`), żeby użytkownicy mogli przeczytać całość.
 */
export const TEMPLATE_SOURCE = {
  title: "Przygotuj się na kryzys! Twoja samodzielność to twoje bezpieczeństwo",
  author: "Civil Defense",
  siteUrl: "https://civildefense.pl/",
  pdfUrl:
    "https://civildefense.pl/wp-content/uploads/2025/04/PORADNIK_CIVIL_DEFENSE-PLIK.pdf",
};

/** Ilość pozycji szablonu dla `people` osób (co najmniej 1). */
export const templateAmount = (
  item: ChecklistTemplateItem,
  people: number,
): number =>
  Math.max(1, Math.ceil((item.fixed ?? 0) + (item.perPerson ?? 0) * people));

// Szablony na podstawie poradnika Civil Defense (rozdz. 6, 7, 8, 9, 10.2.2, 11).
// Nazwy produktów wspólnych dla kilku szablonów (np. koc NRC) muszą być
// identyczne – trafiają do słownika jako jeden produkt. Szablony z tą samą
// lokalizacją liczą ten sam stan, więc nie powtarzaj w nich produktów.
export const checklistTemplates: ChecklistTemplate[] = [
  {
    id: "backpack72",
    name: "Plecak ewakuacyjny 72 h",
    description:
      "Rzeczy na kilka dni poza domem. Dopakuj stałe leki domowników, dokumenty i karty bankowe.",
    placement: "BACKPACK",
    items: [
      // Jedzenie i woda
      { name: "Woda w butelce", size: 1.5, unit: "l", perPerson: 2 },
      { name: "Baton energetyczny", perPerson: 6 },
      { name: "Konserwa mięsna", size: 300, unit: "g", perPerson: 3 },
      { name: "Suchary", size: 250, unit: "g", perPerson: 1 },
      { name: "Tabletki do uzdatniania wody", fixed: 1 },
      { name: "Podgrzewacz chemiczny do posiłków", perPerson: 2 },
      { name: "Sztućce turystyczne (komplet)", perPerson: 1 },
      // Ciepło i nocleg
      { name: "Koc ratunkowy NRC", perPerson: 1 },
      { name: "Śpiwór", perPerson: 1 },
      { name: "Karimata", perPerson: 1 },
      { name: "Ogrzewacz do rąk", perPerson: 2 },
      // Ubrania
      { name: "Bielizna termoaktywna (komplet)", perPerson: 1 },
      { name: "Bielizna i skarpety (komplet)", perPerson: 2 },
      { name: "Peleryna przeciwdeszczowa", perPerson: 1 },
      // Zdrowie i higiena
      { name: "Apteczka podręczna", fixed: 1 },
      { name: "Maseczka ochronna", perPerson: 2 },
      { name: "Zestaw higieniczny (mydło, szczoteczka, pasta)", perPerson: 1 },
      { name: "Chusteczki nawilżane", fixed: 1, perPerson: 0.5 },
      { name: "Płyn do dezynfekcji rąk", fixed: 1 },
      { name: "Worki na śmieci (rolka)", fixed: 1 },
      // Łączność i światło
      { name: "Radio na baterie", fixed: 1 },
      { name: "Latarka", fixed: 1 },
      { name: "Baterie AA", fixed: 8 },
      { name: "Powerbank", fixed: 1 },
      { name: "Kabel do ładowania telefonu", fixed: 1 },
      { name: "Gwizdek", perPerson: 1 },
      // Ogień i narzędzia
      { name: "Zapalniczka", fixed: 1 },
      { name: "Zapałki", fixed: 1 },
      { name: "Krzesiwo", fixed: 1 },
      { name: "Scyzoryk", fixed: 1 },
      { name: "Multitool", fixed: 1 },
      { name: "Sznurek", size: 10, unit: "m", fixed: 1 },
      { name: "Taśma naprawcza (szara)", fixed: 1 },
      { name: "Zestaw do szycia", fixed: 1 },
      // Orientacja i pieniądze
      { name: "Mapa papierowa okolicy", fixed: 1 },
      { name: "Kompas", fixed: 1 },
      { name: "Notes i ołówek", fixed: 1 },
      { name: "Gotówka w małych nominałach", fixed: 1 },
      { name: "Cenna biżuteria (jako środek płatniczy)", fixed: 1 },
    ],
  },
  {
    id: "medkit",
    name: "Apteczka domowa",
    description:
      "Apteczka ratunkowa i leki na czas kryzysu. Dodaj leki przyjmowane na stałe. Jodek potasu przyjmuj wyłącznie na polecenie służb.",
    placement: "MEDKIT",
    items: [
      // Opatrunki
      { name: "Plastry z opatrunkiem", fixed: 1 },
      { name: "Opatrunek indywidualny (jałowy)", fixed: 2 },
      { name: "Gaza jałowa", fixed: 5 },
      { name: "Bandaż elastyczny", fixed: 2 },
      { name: "Chusta trójkątna", fixed: 1 },
      { name: "Opaska uciskowa (staza)", fixed: 1 },
      { name: "Środek do dezynfekcji ran", fixed: 1 },
      { name: "Rękawiczki jednorazowe (para)", fixed: 4 },
      { name: "Maseczka ochronna", perPerson: 2 },
      { name: "Nożyczki", fixed: 1 },
      { name: "Koc ratunkowy NRC", perPerson: 1 },
      { name: "Termometr", fixed: 1 },
      // Leki i suplementy
      { name: "Lek przeciwbólowy", fixed: 1 },
      { name: "Lek przeciwgorączkowy", fixed: 1 },
      { name: "Lek przeciwwymiotny", fixed: 1 },
      { name: "Węgiel leczniczy", fixed: 1 },
      { name: "Elektrolity (saszetka)", perPerson: 6 },
      { name: "Jodek potasu (tabletki)", perPerson: 1 },
      { name: "Witaminy (suplement)", perPerson: 1 },
    ],
  },
  {
    id: "water",
    name: "Woda na 3 dni",
    description:
      "5 l wody na osobę dziennie (3 l do picia + 2 l do gotowania i higieny) przez 3 dni, plus środki do uzdatniania. Pamiętaj o wodzie dla zwierząt.",
    placement: "WAREHOUSE",
    items: [
      // 5 l × 3 dni = 15 l na osobę → 3 baniaki 5 l
      { name: "Woda w baniaku", size: 5, unit: "l", perPerson: 3 },
      { name: "Kanister na wodę", size: 10, unit: "l", fixed: 1 },
      { name: "Filtr do wody", fixed: 1 },
      { name: "Tabletki do uzdatniania wody", fixed: 1 },
      { name: "Sterylizator UV do wody", fixed: 1 },
      { name: "Gaza do przecedzania wody", fixed: 2 },
    ],
  },
  {
    id: "food",
    name: "Żywność na 3 dni",
    description:
      "Trwała żywność na minimum 3 dni. Dla dzieci dodaj przeciery i mleko modyfikowane, dla zwierząt – karmę. Przechowuj w chłodnym, ciemnym miejscu.",
    placement: "WAREHOUSE",
    items: [
      // Produkty suche
      { name: "Ryż", size: 1, unit: "kg", perPerson: 0.3 },
      { name: "Kasza", size: 1, unit: "kg", perPerson: 0.3 },
      { name: "Mleko w proszku", size: 500, unit: "g", perPerson: 0.3 },
      {
        name: "Puree ziemniaczane w proszku",
        size: 100,
        unit: "g",
        perPerson: 1,
      },
      { name: "Zupa w proszku (saszetka)", perPerson: 3 },
      { name: "Suchary", size: 250, unit: "g", perPerson: 1 },
      { name: "Kakao", size: 150, unit: "g", fixed: 1 },
      // Konserwy i przetwory
      { name: "Konserwa mięsna", size: 300, unit: "g", perPerson: 2 },
      { name: "Konserwa rybna", size: 170, unit: "g", perPerson: 2 },
      { name: "Danie gotowe w słoiku", size: 500, unit: "g", perPerson: 2 },
      { name: "Kiszonki", size: 900, unit: "g", perPerson: 0.5 },
      { name: "Dżem", size: 280, unit: "g", fixed: 1 },
      { name: "Miód", size: 400, unit: "g", fixed: 1 },
      // Przekąski
      { name: "Baton energetyczny", perPerson: 3 },
      { name: "Czekolada", size: 100, unit: "g", perPerson: 2 },
      { name: "Orzechy", size: 200, unit: "g", perPerson: 1 },
      { name: "Suszone owoce", size: 200, unit: "g", perPerson: 1 },
    ],
  },
  {
    id: "home",
    name: "Dom na czas kryzysu",
    description:
      "Wyposażenie domu na awarię prądu, wody i ogrzewania. Dopasuj do potrzeb rodziny (np. pieluchy, podpaski, zapas paliwa).",
    placement: "WAREHOUSE",
    items: [
      // Światło i łączność
      { name: "Radio na baterie", fixed: 1 },
      { name: "Latarka", fixed: 1 },
      { name: "Latarka czołowa", perPerson: 1 },
      { name: "Baterie AA", fixed: 12 },
      { name: "Powerbank", fixed: 2 },
      { name: "Świeca", fixed: 10 },
      // Gotowanie i ciepło
      { name: "Kuchenka turystyczna", fixed: 1 },
      { name: "Kartusz gazowy", fixed: 3 },
      { name: "Podgrzewacze tealight (opakowanie)", fixed: 1 },
      { name: "Zapalniczka", fixed: 2 },
      { name: "Zapałki", fixed: 2 },
      { name: "Koc ratunkowy NRC", perPerson: 1 },
      { name: "Śpiwór", perPerson: 1 },
      { name: "Karimata", perPerson: 1 },
      { name: "Termofor", perPerson: 1 },
      { name: "Bielizna termoaktywna (komplet)", perPerson: 1 },
      { name: "Taśma uszczelniająca do okien", fixed: 1 },
      // Higiena i sanitariaty
      { name: "Szare mydło", perPerson: 1 },
      { name: "Soda oczyszczona", size: 500, unit: "g", fixed: 1 },
      { name: "Chusteczki nawilżane", fixed: 1, perPerson: 1 },
      { name: "Płyn do dezynfekcji rąk", fixed: 1 },
      { name: "Papier toaletowy (rolka)", perPerson: 4 },
      { name: "Worki na śmieci (rolka)", fixed: 2 },
      { name: "Wiadro z pokrywką", fixed: 1 },
      // Narzędzia i inne
      { name: "Scyzoryk", fixed: 1 },
      { name: "Podstawowy zestaw narzędzi", fixed: 1 },
      { name: "Notes i ołówek", fixed: 1 },
      { name: "Gotówka w małych nominałach", fixed: 1 },
      { name: "Kanister z paliwem", size: 10, unit: "l", fixed: 1 },
      { name: "Gry planszowe lub karty", fixed: 1 },
      { name: "Broń (np. wiatrówka lub pistolet gazowy)", fixed: 1 },
    ],
  },
  {
    id: "documents",
    name: "Dokumenty",
    description:
      "Kopie najważniejszych dokumentów domowników w jednym, wodoszczelnym etui – do zabrania przy ewakuacji.",
    placement: "BACKPACK",
    items: [
      { name: "Kopia dowodu osobistego", perPerson: 1 },
      { name: "Kopia dokumentacji medycznej", perPerson: 1 },
      { name: "Kopia aktu własności / umowy najmu", fixed: 1 },
      { name: "Kopia polis ubezpieczeniowych", fixed: 1 },
      { name: "Lista kontaktów alarmowych (papierowa)", perPerson: 1 },
      { name: "Plan ewakuacji i miejsce spotkania rodziny (kartka)", fixed: 1 },
      { name: "Pendrive z kopiami dokumentów", fixed: 1 },
      { name: "Zapasowe klucze", fixed: 1 },
      { name: "Wodoszczelne etui na dokumenty", fixed: 1 },
    ],
  },
];
