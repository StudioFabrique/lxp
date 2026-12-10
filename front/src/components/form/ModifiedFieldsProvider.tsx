import { useCallback, type PropsWithChildren } from "react";
import {
  get,
  useFormState,
  useWatch,
  type Control,
  type FieldValues,
} from "react-hook-form";
import { isSameFieldValue } from "./is-same-field-value";
import { ModifiedFieldsContext } from "./modified-fields-context";

type Props<TFieldValues extends FieldValues, TOutput> = PropsWithChildren<{
  control: Control<TFieldValues, unknown, TOutput>;
  /** Faux en création : il n'y a pas encore de valeur enregistrée à comparer. */
  enabled?: boolean;
}>;

/**
 * Signale les champs modifiés d'un formulaire d'édition. La référence est
 * `defaultValues` : charger ou enregistrer des données doit passer par `reset`.
 */
export default function ModifiedFieldsProvider<
  TFieldValues extends FieldValues,
  TOutput,
>({ control, enabled = true, children }: Props<TFieldValues, TOutput>) {
  const values = useWatch({ control });
  const { defaultValues } = useFormState({ control });
  const getChange = useCallback(
    (name: string) => {
      const saved: unknown = get(defaultValues, name);
      return {
        isModified: enabled && !isSameFieldValue(get(values, name), saved),
        saved,
      };
    },
    [enabled, values, defaultValues],
  );

  return (
    <ModifiedFieldsContext value={getChange}>{children}</ModifiedFieldsContext>
  );
}
