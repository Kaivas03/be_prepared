import moment from "moment";

type dateFormats =
  | "DD.MM.YYYY"
  | "DD.MM.YYYY HH:mm"
  | "DD.MM.YYYY HH:mm:ss"
  | "HH:mm"
  | "HH:mm:ss";

export const formatDateToSave = (
  date: Date | string,
  timestamp = false,
): string => {
  if (timestamp) {
    return moment(date).format("yyyy-MM-DDTHH:mm");
  } else {
    return moment(date).format("yyyy-MM-DD");
  }
};

export const parseDate = (
  date: Date | string,
  format: dateFormats = "DD.MM.YYYY",
): string => {
  return date ? moment(new Date(date)).format(format) : "";
};

export const parseTimeStamp = (
  timeStamp: Date | string,
  format: dateFormats = "DD.MM.YYYY HH:mm",
): string => {
  return timeStamp ? moment(new Date(timeStamp)).format(format) : "";
};
