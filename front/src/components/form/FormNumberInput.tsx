import { useId } from "react";
import {
  FieldError,
  FieldPath,
  FieldValues,
  UseFormRegister,
} from "react-hook-form";
import { cn } from "../../utils/cn";
import ModifiedIndicator from "./ModifiedIndicator";

interface FormNumberInputProps<TFieldValues extends FieldValues> {
  label: string;
  name: FieldPath<TFieldValues>;
  register: UseFormRegister<TFieldValues>;
  error?: FieldError;
  placeholder?: string;
  disabled?: boolean;
  min?: number;
  helperText?: string;
}

const FormNumberInput = <TFieldValues extends FieldValues,>({
  label,
  name,
  register,
  error,
  placeholder,
  disabled,
  min,
  helperText,
}: FormNumberInputProps<TFieldValues>) => {
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  let describedBy: string | undefined;
  if (error) describedBy = errorId;
  else if (helperText) describedBy = helperId;

  return (
    <div className="flex flex-col gap-y-2 w-full">
      <label htmlFor={fieldId} className="text-sm font-bold">
        {label}
        <ModifiedIndicator name={name} />
      </label>
      <input
        {...register(name, { valueAsNumber: true })}
        className={cn("w-full input input-bordered focus:outline-none disabled:cursor-not-allowed disabled:text-base-content/60", error && "input-error")}
        type="number"
        id={fieldId}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        step="any"
        inputMode="decimal"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {error && (
        <p id={errorId} className="text-error text-xs" role="alert">
          {error.message}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-base-content/60 text-xs">
          {helperText}
        </p>
      )}
    </div>
  );
};

export default FormNumberInput;
