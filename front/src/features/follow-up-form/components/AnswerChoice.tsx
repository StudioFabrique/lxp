import type { UseFormRegisterReturn } from "react-hook-form";
import { cn } from "../../../utils/cn";

type Props = {
  field: UseFormRegisterReturn;
  value: string;
  label: string;
  isSelected: boolean;
  className?: string;
};

/** Réponse à cocher, présentée comme les propositions des quiz. */
const AnswerChoice = ({ field, value, label, isSelected, className }: Props) => (
  <label
    className={cn(
      "btn h-auto min-h-12 normal-case focus-within:ring-2 focus-within:ring-primary",
      isSelected ? "btn-primary" : "btn-outline btn-primary",
      className,
    )}
  >
    <input {...field} type="radio" className="sr-only" value={value} />
    {label}
  </label>
);

export default AnswerChoice;
