const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || Number.isNaN(value);

/**
 * Compare une valeur saisie à la valeur enregistrée. Un champ vidé équivaut à un
 * champ jamais renseigné : `""`, `null`, `undefined` et `NaN` sont identiques.
 */
export function isSameFieldValue(current: unknown, saved: unknown): boolean {
  if (isEmpty(current) || isEmpty(saved)) {
    return isEmpty(current) && isEmpty(saved);
  }
  if (Object.is(current, saved)) return true;
  if (current instanceof Date && saved instanceof Date) {
    return current.getTime() === saved.getTime();
  }
  if (Array.isArray(current) && Array.isArray(saved)) {
    return (
      current.length === saved.length &&
      current.every((item, index) => isSameFieldValue(item, saved[index]))
    );
  }
  // Les fichiers et autres instances se comparent par référence, traitée plus haut.
  const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    Object.prototype.toString.call(value) === "[object Object]";
  if (isPlainObject(current) && isPlainObject(saved)) {
    const keys = new Set([...Object.keys(current), ...Object.keys(saved)]);
    return [...keys].every((key) => isSameFieldValue(current[key], saved[key]));
  }
  return false;
}
