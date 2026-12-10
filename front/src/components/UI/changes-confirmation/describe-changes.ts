import { get } from "react-hook-form";
import { isSameFieldValue } from "../../form/is-same-field-value";
import { formatNumber } from "../../../utils/helpers/format-number";
import { localeDate } from "./format-change-date";

export type Change = {
  label: string;
  /** Absents lorsque la valeur ne se résume pas en texte (fichier, image). */
  before?: string;
  after?: string;
};

type Field =
  string | { label: string; format: (value: unknown) => string | undefined };

const EMPTY = "Vide";
const MAX_LENGTH = 120;

const shorten = (text: string) =>
  text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH).trimEnd()}…` : text;

const itemName = (item: unknown): string | undefined => {
  if (typeof item === "string") return item;
  if (typeof item !== "object" || item === null) return undefined;
  const record = item as Record<string, unknown>;
  const name = [
    record.name,
    record.title,
    record.label,
    record.url,
    record.value,
  ].find((value) => typeof value === "string" && value !== "");
  return typeof name === "string" ? name : undefined;
};

/** Texte lisible d'une valeur ; `undefined` si elle n'en a pas. */
export function formatChangeValue(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") return EMPTY;
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (typeof value === "number") {
    return Number.isNaN(value) ? EMPTY : formatNumber(value);
  }
  if (typeof value === "string") {
    const isoDate = /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/.exec(
      value,
    );
    if (isoDate) return `${isoDate[3]}/${isoDate[2]}/${isoDate[1]}`;
    // Le contenu riche est montré sans ses balises.
    const text = value
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text ? shorten(text) : EMPTY;
  }
  if (value instanceof Date) return localeDate(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return EMPTY;
    const names = value.map(itemName);
    return names.every(Boolean) ? shorten(names.join(", ")) : undefined;
  }
  return undefined;
}

/**
 * Liste les champs qui diffèrent entre les valeurs enregistrées et saisies.
 * Seuls les champs nommés dans `fields` sont présentés, dans cet ordre.
 */
export function describeChanges(
  saved: unknown,
  current: unknown,
  fields: Record<string, Field>,
): Change[] {
  return Object.entries(fields).flatMap(([name, field]) => {
    const before: unknown = get(saved, name);
    const after: unknown = get(current, name);
    if (isSameFieldValue(after, before)) return [];
    const label = typeof field === "string" ? field : field.label;
    const format = typeof field === "string" ? formatChangeValue : field.format;
    return [{ label, before: format(before), after: format(after) }];
  });
}
