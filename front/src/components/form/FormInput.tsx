import { useId, type ComponentPropsWithoutRef } from "react";
import {
  FieldError,
  FieldPath,
  FieldValues,
  UseFormRegister,
} from "react-hook-form";
import { cn } from "../../utils/cn";
import ModifiedIndicator from "./ModifiedIndicator";

interface FormInputProps<TFieldValues extends FieldValues> {
  label: string;
  name: FieldPath<TFieldValues>;
  register: UseFormRegister<TFieldValues>;
  error?: FieldError;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
  autoComplete?: ComponentPropsWithoutRef<"input">["autoComplete"];
}

const FormInput = <TFieldValues extends FieldValues,>({
  label,
  name,
  register,
  error,
  placeholder,
  disabled,
  type = "text",
  autoComplete,
}: FormInputProps<TFieldValues>) => {
  const fieldId = useId();
  return (
    <div className="flex flex-col gap-y-2 w-full">
      <label htmlFor={fieldId} className="text-sm font-bold">
        {label}
        <ModifiedIndicator name={name} />
      </label>
      <input
        {...register(name)}
        className={cn("w-full input input-bordered focus:outline-none disabled:cursor-not-allowed disabled:text-base-content/60", error && "input-error")}
        type={type}
        autoComplete={autoComplete}
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        placeholder={placeholder}
        disabled={disabled}
      />
      {/* Emplacement réservé : l'apparition du message ne décale pas les champs suivants. */}
      <p id={`${fieldId}-error`} role={error ? "alert" : undefined} className="min-h-4 text-error text-xs">{error?.message}</p>
    </div>
  );
};

export default FormInput;
