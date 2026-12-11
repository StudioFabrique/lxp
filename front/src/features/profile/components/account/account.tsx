import { FC, Ref, useContext } from "react";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import ManagePassword from "./manage-password";
import { passwordSchema } from "../../schemas/password-schema";
import { profileApi } from "../../api/profile.api";
import PromoteToRoot from "./promote-to-root";
import { AuthContext } from "../../../../store/AuthProvider";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";

const Account: FC<{
  formRef: Ref<HTMLFormElement>;
}> = ({ formRef }) => {
  const { user } = useContext(AuthContext);
  const canBecomeRoot =
    user?.roles[0]?.role === "admin" && user.roles[0].rank === 1;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPass: "", newPass: "", confirmNewPass: "" },
  });

  const onSubmit = (data: {
    oldPass: string;
    newPass: string;
    confirmNewPass: string;
  }) => {
    profileApi.mutations
      .updatePassword({ oldPass: data.oldPass, newPass: data.newPass })
      .then(() =>
        toast.success("Informations du compte sauvegardé avec succès !"),
      )
      .catch((err) => {
        const errorMessage = getApiErrorMessage(err, "Erreur inconnue");
        toast.error(errorMessage);
      });
  };

  return (
    <>
      <form
        ref={formRef}
        onSubmit={handleSubmit(onSubmit, (errs) => {
          const firstError = Object.values(errs)[0];
          if (firstError?.message) toast.error(firstError.message);
        })}
      >
        <ManagePassword formProps={{ register, errors }} />
      </form>
      {canBecomeRoot ? <PromoteToRoot /> : null}
    </>
  );
};

export default Account;
