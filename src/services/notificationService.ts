import * as Notifications from "expo-notifications";
import Storage from "expo-sqlite/kv-store";
import moment from "moment";
import { Alert } from "react-native";
import { hasExpiration, pluralPl } from "../constants/utils";
import { Resource } from "../db/dbTypes";

/** Godzina przypomnienia o końcu ważności (na razie stała). */
export const EXP_REMIND_HOUR = 9;

/** Termin przypomnienia o ważności: `expiration − days` o 9:00. */
export const expirationReminderDate = (expiration: string, days: number) =>
  moment(expiration, "YYYY-MM-DD")
    .subtract(days, "days")
    .hour(EXP_REMIND_HOUR)
    .minute(0)
    .second(0)
    .millisecond(0)
    .toDate();

const expiresInText = (days: number) => {
  if (days === 0) return "traci ważność dziś";
  if (days === 1) return "traci ważność jutro";
  return `traci ważność za ${days} ${pluralPl(days, "dzień", "dni", "dni")}`;
};

// Konfiguracja jak powiadomienia mają się zachowywać, gdy aplikacja jest otwarta

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Ciche sprawdzenie statusu – bez prośby i bez komunikatu
export const hasNotificationPermission = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
};

/**
 * Status uprawnień: `granted`, `undetermined` (można zapytać) albo `blocked`
 * (odmowa bez możliwości ponownego pytania – tylko ustawienia telefonu).
 */
export type NotificationPermissionStatus =
  | "granted"
  | "undetermined"
  | "blocked";

export const getNotificationPermissionStatus =
  async (): Promise<NotificationPermissionStatus> => {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status === "granted") return "granted";
    return canAskAgain ? "undetermined" : "blocked";
  };

// Prosi o uprawnienia (jeśli trzeba) i informuje użytkownika o odmowie.
// Wywoływać dopiero w reakcji na akcję użytkownika, nie przy starcie aplikacji.
export const requestNotificationPermissions = async (showAlert = true) => {
  if (await hasNotificationPermission()) return true;

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") {
    if (showAlert) {
      Alert.alert(
        "Brak uprawnień",
        "Aby otrzymywać powiadomienia, zezwól na nie w ustawieniach telefonu.",
      );
    }
    return false;
  }
  return true;
};

/* ---------- Planowanie: lista docelowych powiadomień ---------- */

/** Powiadomienie, które powinno być zaplanowane w systemie. */
type PlannedNotification = {
  identifier: string;
  date: Date;
  title: string;
  body: string;
  data: Record<string, string>;
};

/** Typ w `content.data` – po nim rozpoznajemy tap w podsumowanie. */
export const DIGEST_NOTIFICATION_TYPE = "digest";

// Prefiksy naszych powiadomień – tylko takie synchronizacja anuluje
const OWN_PREFIXES = ["exp_", "rem_", "digest_"];

/** Powiadomienia zapasu: `exp_<id>` (koniec ważności) i `rem_<id>` (zużycie). */
const resourceNotifications = (
  resource: Resource,
  now: Date,
): PlannedNotification[] => {
  const productName = resource.product.name;
  const result: PlannedNotification[] = [];

  // 1. PRZYPOMNIENIE O KOŃCU WAŻNOŚCI – `exp_remind_days` przed terminem, 9:00.
  // Bez ilości w treści – „Zużyj 1” nie przeplanowuje powiadomień.
  const days = resource.exp_remind_days;
  if (
    hasExpiration(resource.expiration) &&
    days !== undefined &&
    days !== null
  ) {
    const date = expirationReminderDate(resource.expiration, days);
    if (date > now) {
      result.push({
        identifier: `exp_${resource.id}`,
        date,
        title: "Koniec ważności produktu! ⚠️",
        body: `Twój produkt „${productName}” ${expiresInText(days)}`,
        data: { type: "expiration" },
      });
    }
  }

  // 2. PRZYPOMNIENIE O PLANOWANYM ZUŻYCIU
  if (resource.remind) {
    const date = moment(resource.remind).toDate();
    if (date > now) {
      result.push({
        identifier: `rem_${resource.id}`,
        date,
        title: `Przypomnienie: ${productName} 🔔`,
        body: resource.remind_text || `Czas zużyć: ${productName}`,
        data: { type: "remind" },
      });
    }
  }

  return result;
};

/* ---------- Okresowe podsumowanie (digest) ---------- */

export type DigestFrequency = "weekly" | "biweekly" | "monthly" | "off";

export const digestFrequencies: { value: DigestFrequency; label: string }[] = [
  { value: "weekly", label: "Co tydzień" },
  { value: "biweekly", label: "Co 2 tygodnie" },
  { value: "monthly", label: "Co miesiąc" },
  { value: "off", label: "Wyłączone" },
];

// Preferencja w magazynie klucz-wartość (jak motyw) – bez migracji `prepper.db`
const DIGEST_FREQUENCY_KEY = "digestFrequency";

export const getDigestFrequency = (): DigestFrequency => {
  try {
    const v = Storage.getItemSync(DIGEST_FREQUENCY_KEY);
    const found = digestFrequencies.find((f) => f.value === v);
    return found ? found.value : "weekly";
  } catch {
    return "weekly";
  }
};

export const setDigestFrequency = (frequency: DigestFrequency) => {
  try {
    Storage.setItemSync(DIGEST_FREQUENCY_KEY, frequency);
  } catch {
    // brak zapisu = domyślna częstotliwość po restarcie
  }
};

/** Niedziela, 10:00. */
const DIGEST_WEEKDAY = 0;
export const DIGEST_HOUR = 10;
/** Ile kolejnych podsumowań planujemy z wyprzedzeniem. */
const DIGEST_COUNT = 8;
/** Okno „traci ważność” liczone od dnia podsumowania. */
const DIGEST_SOON_DAYS = 30;
// Stały punkt odniesienia dla „co 2 tygodnie” (niedziela): parzystość tygodni
// nie zależy od dnia, w którym aplikacja przeplanowuje powiadomienia
const BIWEEKLY_ANCHOR = "2024-01-07";

/** Kolejne terminy podsumowań wg częstotliwości. */
const digestDates = (frequency: DigestFrequency, now: Date): Date[] => {
  if (frequency === "off") return [];

  const d = moment(now)
    .day(DIGEST_WEEKDAY)
    .hour(DIGEST_HOUR)
    .minute(0)
    .second(0)
    .millisecond(0);
  if (!d.isAfter(now)) d.add(1, "week");

  const anchor = moment(BIWEEKLY_ANCHOR, "YYYY-MM-DD");
  const dates: Date[] = [];
  // Limit iteracji: „co miesiąc” trafia co 4–5 tygodni
  for (let i = 0; dates.length < DIGEST_COUNT && i < DIGEST_COUNT * 6; i++) {
    const weeks = Math.round(d.clone().startOf("day").diff(anchor, "days") / 7);
    const include =
      frequency === "weekly" ||
      (frequency === "biweekly" && weeks % 2 === 0) ||
      (frequency === "monthly" && d.date() <= 7); // pierwsza niedziela miesiąca
    if (include) dates.push(d.toDate());
    d.add(1, "week");
  }
  return dates;
};

const productsText = (n: number) =>
  `${n} ${pluralPl(n, "produkt", "produkty", "produktów")}`;

/**
 * Treść podsumowania na dzień `date` (`YYYY-MM-DD`) wyliczona z góry z dat
 * ważności; `null`, gdy nie ma czego zgłaszać.
 */
const digestBody = (expirations: string[], date: string): string | null => {
  const soonEnd = moment(date, "YYYY-MM-DD")
    .add(DIGEST_SOON_DAYS, "days")
    .format("YYYY-MM-DD");
  // Daty `YYYY-MM-DD` porównują się poprawnie tekstowo
  const expired = expirations.filter((e) => e < date).length;
  const soon = expirations.filter((e) => e >= date && e <= soonEnd).length;

  const parts: string[] = [];
  if (expired > 0) parts.push(`${productsText(expired)} po terminie`);
  if (soon > 0) {
    const verb = pluralPl(soon, "traci", "tracą", "traci");
    parts.push(
      `${productsText(soon)} ${verb} ważność w ciągu ${DIGEST_SOON_DAYS} dni`,
    );
  }
  return parts.length > 0 ? parts.join(", ") : null;
};

const digestNotifications = (
  expirations: string[],
  frequency: DigestFrequency,
  now: Date,
): PlannedNotification[] =>
  digestDates(frequency, now).flatMap((date, n) => {
    const body = digestBody(expirations, moment(date).format("YYYY-MM-DD"));
    return body
      ? [
          {
            identifier: `digest_${n}`,
            date,
            title: "Podsumowanie zapasów 📋",
            body,
            data: { type: DIGEST_NOTIFICATION_TYPE },
          },
        ]
      : [];
  });

/* ---------- Synchronizacja z systemem ---------- */

// iOS przechowuje maks. 64 zaplanowane powiadomienia (nadmiarowe przepadają
// po cichu). Zostawiamy margines; dalsze terminy obejmuje podsumowanie.
const MAX_SCHEDULED = 60;

// Podpis terminu i treści – niezmienione powiadomienia nie są przeplanowywane
const signature = (n: PlannedNotification) =>
  `${n.date.getTime()}|${n.title}|${n.body}`;

const isOwn = (identifier: string) =>
  OWN_PREFIXES.some((p) => identifier.startsWith(p));

/** Liczba zaplanowanych powiadomień aplikacji (`exp_`, `rem_`, `digest_`). */
export const countScheduledNotifications = async () =>
  (await Notifications.getAllScheduledNotificationsAsync()).filter((r) =>
    isOwn(r.identifier),
  ).length;

/**
 * Doprowadza zaplanowane powiadomienia do stanu wynikającego z zapasów:
 * podsumowania (≤ 8) + indywidualne `exp_` / `rem_` dla najbliższych terminów.
 * Anuluje tylko zmienione i zbędne, planuje tylko brakujące. Bez uprawnień
 * nic nie robi (i o nie nie prosi).
 *
 * `force` – planuje wszystko od nowa, bez porównywania z listą zaplanowanych.
 * Na Androidzie `getAllScheduledNotificationsAsync` zwraca zapisaną listę
 * expo-notifications, a nie faktyczne alarmy systemu: alarm skasowany przez
 * system (wymuszone zatrzymanie, oszczędzanie baterii producenta) nadal jest
 * na liście, więc zwykła synchronizacja uznałaby go za aktualny i nigdy nie
 * ustawiła ponownie.
 */
export const syncScheduledNotifications = async (
  resources: Resource[],
  force = false,
) => {
  if (!(await hasNotificationPermission())) return;

  const now = new Date();
  const digests = digestNotifications(
    resources.map((r) => r.expiration).filter(hasExpiration),
    getDigestFrequency(),
    now,
  );
  const individual = resources
    .flatMap((r) => resourceNotifications(r, now))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_SCHEDULED - digests.length);

  const desired = new Map(
    [...digests, ...individual].map((n) => [n.identifier, n]),
  );

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const upToDate = new Set<string>();
  for (const req of scheduled) {
    const id = req.identifier;
    if (!isOwn(id)) continue;
    const want = desired.get(id);
    if (!force && want && req.content.data?.sig === signature(want)) {
      upToDate.add(id);
    } else {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  }

  for (const n of desired.values()) {
    if (upToDate.has(n.identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: n.identifier,
      content: {
        title: n.title,
        body: n.body,
        sound: true,
        data: { ...n.data, sig: signature(n) },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: n.date,
      },
    });
  }
};
