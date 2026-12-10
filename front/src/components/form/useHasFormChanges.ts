import {
  get,
  useFormState,
  useWatch,
  type Control,
  type FieldValues,
} from "react-hook-form";
import { isSameFieldValue } from "./is-same-field-value";

/**
 * Vrai dès qu'une valeur diffère de `defaultValues` : modification en édition,
 * première saisie en création. Sert à n'activer l'enregistrement qu'à ce moment.
 */
export function useHasFormChanges<TFieldValues extends FieldValues, TOutput>(
  control: Control<TFieldValues, unknown, TOutput>,
  /** Champs remplis automatiquement, qui ne comptent pas comme une saisie. */
  ignoredFields: string[] = [],
): boolean {
  const values = useWatch({ control });
  const { defaultValues } = useFormState({ control });
  const names = new Set([
    ...Object.keys(values ?? {}),
    ...Object.keys(defaultValues ?? {}),
  ]);

  return [...names].some(
    (name) =>
      !ignoredFields.includes(name) &&
      !isSameFieldValue(get(values, name), get(defaultValues, name)),
  );
}
