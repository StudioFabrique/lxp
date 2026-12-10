import { LoaderCircle } from "lucide-react";
import { ReactNode } from "react";

interface SubmitButtonProps {
  children?: ReactNode;
  label: string;
  loadingLabel: string;
  isLoading: boolean;
  disabled?: boolean;
  isDisabled?: boolean;
}

const SubmitButton = ({
  children,
  label,
  loadingLabel,
  isLoading,
  disabled = true,
  isDisabled = false,
}: SubmitButtonProps) => {
  return (
    <>
      {isLoading ? (
        <button className="btn btn-primary" disabled={isLoading}>
          <LoaderCircle className="size-5 animate-spin" />
          <p className="flex-1">{loadingLabel}</p>
        </button>
      ) : (
        <button
          className="btn btn-primary"
          type="submit"
          disabled={!disabled || isDisabled}
        >
          {children ? <>{children}</> : null}

          {label}
        </button>
      )}
    </>
  );
};

export default SubmitButton;
