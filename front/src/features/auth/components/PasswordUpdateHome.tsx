import { LoaderCircle } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { passwordCreationSchema } from "../auth.schema";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { accountApi } from "../api/account.api";
import PasswordForm from "./PasswordForm";
import PasswordUpdateSuccess from "./PasswordUpdateSuccess";
import PasswordUpdateError from "./PasswordUpdateError";
import AuthPageWrapper from "./AuthPageWrapper";
import DisabledReason from "../../../components/UI/disabled-reason";

type Props = {
  message: string;
  title?: string;
  description?: string;
};

type PasswordUpdateValues = {
  password: string;
  confirmPassword: string;
};

const PasswordUpdateHome = ({ message, title, description }: Props) => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("id") ?? "";

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordUpdateValues>({
    resolver: zodResolver(passwordCreationSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const isIncomplete = !watch("password") || !watch("confirmPassword");

  const onSubmit = async (data: PasswordUpdateValues) => {
    setIsLoading(true);
    setError("");
    try {
      const res = await accountApi.activateAccount(token, data.password);
      if (res.success) setSuccess(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Une erreur est survenue";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPageWrapper
      title={title ?? "Mise à jour du mot de passe"}
      description={!error && !success ? description : undefined}
    >
      {error.length > 0 && (
        <section className="flex flex-col gap-y-8 justify-center items-center">
          <PasswordUpdateError error={error} url="/" />
        </section>
      )}
      {error.length === 0 && success && (
        <section className="flex flex-col place-items-center">
          <PasswordUpdateSuccess message={message} url="/" />
        </section>
      )}
      {error.length === 0 && !success && (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <PasswordForm register={register} watch={watch} errors={errors} />
          <DisabledReason
            reason={
              isIncomplete
                ? "Saisissez et confirmez le mot de passe"
                : undefined
            }
            className="mt-2 w-full flex-col"
          >
            <button
              type="submit"
              disabled={isLoading || isIncomplete}
              className="btn btn-primary w-full"
            >
              {isLoading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                "Valider"
              )}
            </button>
          </DisabledReason>
        </form>
      )}
    </AuthPageWrapper>
  );
};

export default PasswordUpdateHome;
