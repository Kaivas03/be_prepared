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

/** Ilość pozycji szablonu dla `people` osób (co najmniej 1). */
export const templateAmount = (
  item: ChecklistTemplateItem,
  people: number,
): number =>
  Math.max(1, Math.ceil((item.fixed ?? 0) + (item.perPerson ?? 0) * people));

// Nazwy produktów wspólnych dla kilku szablonów (np. koc NRC) muszą być
// identyczne – trafiają do słownika jako jeden produkt.
export const checklistTemplates: ChecklistTemplate[] = [
  {
    id: "backpack72",
    name: "Plecak ewakuacyjny 72 h",
    description:
      "Najważniejsze rzeczy na 3 dni poza domem. Dopakuj stałe leki domowników i gotówkę.",
    placement: "BACKPACK",
    items: [
      { name: "Woda w butelce", size: 1.5, unit: "l", perPerson: 2 },
      { name: "Baton energetyczny", perPerson: 6 },
      { name: "Konserwa mięsna", size: 300, unit: "g", perPerson: 3 },
      { name: "Suchary", size: 250, unit: "g", perPerson: 1 },
      { name: "Latarka", fixed: 1 },
      { name: "Baterie AA", fixed: 8 },
      { name: "Powerbank", fixed: 1 },
      { name: "Radio na baterie", fixed: 1 },
      { name: "Apteczka podręczna", fixed: 1 },
      { name: "Koc ratunkowy NRC", perPerson: 1 },
      { name: "Zapalniczka", fixed: 1 },
      { name: "Scyzoryk", fixed: 1 },
      { name: "Gwizdek", perPerson: 1 },
      { name: "Peleryna przeciwdeszczowa", perPerson: 1 },
      { name: "Bielizna i skarpety (komplet)", perPerson: 2 },
      { name: "Maseczka ochronna", perPerson: 2 },
      { name: "Chusteczki nawilżane", fixed: 1, perPerson: 0.5 },
      { name: "Płyn do dezynfekcji rąk", fixed: 1 },
    ],
  },
  {
    id: "medkit",
    name: "Apteczka domowa",
    description:
      "Podstawowe wyposażenie apteczki. Dodaj leki przyjmowane na stałe przez domowników.",
    placement: "MEDKIT",
    items: [
      { name: "Plastry z opatrunkiem", fixed: 1 },
      { name: "Bandaż elastyczny", fixed: 2 },
      { name: "Gaza jałowa", fixed: 5 },
      { name: "Środek do dezynfekcji ran", fixed: 1 },
      { name: "Rękawiczki jednorazowe (para)", fixed: 4 },
      { name: "Nożyczki", fixed: 1 },
      { name: "Chusta trójkątna", fixed: 1 },
      { name: "Koc ratunkowy NRC", perPerson: 1 },
      { name: "Lek przeciwbólowy", fixed: 1 },
      { name: "Lek przeciwgorączkowy", fixed: 1 },
      { name: "Węgiel leczniczy", fixed: 1 },
      { name: "Elektrolity (saszetka)", perPerson: 4 },
      { name: "Termometr", fixed: 1 },
    ],
  },
  {
    id: "water",
    name: "Woda na 3 dni",
    description:
      "3 l wody na osobę dziennie (picie i gotowanie) przez 3 dni, plus zapas na uzdatnianie.",
    placement: "WAREHOUSE",
    items: [
      // 3 l × 3 dni = 9 l na osobę → 1,8 baniaka 5 l
      { name: "Woda w baniaku", size: 5, unit: "l", perPerson: 1.8 },
      { name: "Tabletki do uzdatniania wody", fixed: 1 },
      { name: "Kanister na wodę", size: 10, unit: "l", fixed: 1 },
    ],
  },
  {
    id: "documents",
    name: "Dokumenty",
    description:
      "Kopie najważniejszych dokumentów w wodoszczelnym etui – do zabrania przy ewakuacji.",
    placement: "BACKPACK",
    items: [
      { name: "Kopia dowodu osobistego", perPerson: 1 },
      { name: "Kopia dokumentacji medycznej", perPerson: 1 },
      { name: "Kopia aktu własności / umowy najmu", fixed: 1 },
      { name: "Kopia polis ubezpieczeniowych", fixed: 1 },
      { name: "Lista kontaktów alarmowych (papierowa)", perPerson: 1 },
      { name: "Pendrive z kopiami dokumentów", fixed: 1 },
      { name: "Zapasowe klucze", fixed: 1 },
      { name: "Wodoszczelne etui na dokumenty", fixed: 1 },
    ],
  },
];
