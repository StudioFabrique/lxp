import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { showFormErrors } from "../../../components/form/form-errors";
import Modal from "../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatNumber } from "../../../utils/helpers/format-number";
import { useFillRemainingHeight } from "../../../hooks/useFillRemainingHeight";
import { notificationApi, notificationKeys } from "../api/notification.api";
import { messageFormId } from "../message-form";
import { messagePath } from "../notification.paths";
import {
  availableVariables,
  createMessageSchema,
  emptyMessage,
  toMessagePayload,
  type MessageFormValues,
} from "../notification.schema";
import type { NotificationAudience, Recipient, TargetGroup } from "../notification.types";
import AudienceDropdown from "./AudienceDropdown";
import AudienceSelection from "./AudienceSelection";
import ContentFields from "./ContentFields";
import GroupDrawer from "./GroupDrawer";
import MessagePreview from "./MessagePreview";
import RecipientsDrawer from "./RecipientsDrawer";
import TemplateLibraryModal from "./TemplateLibraryModal";

const MessageForm = ({ groups }: { groups: TargetGroup[] }) => {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  // Le message occupe la hauteur restante de la page.
  useFillRemainingHeight(formRef);
  const queryClient = useQueryClient();
  const resolver = useMemo(() => zodResolver(createMessageSchema(groups)), [groups]);
  const form = useForm<MessageFormValues>({ resolver, defaultValues: emptyMessage });
  const [audience, groupId, recipients] = useWatch({
    control: form.control,
    name: ["audience", "groupId", "recipients"],
  });
  const group =
    audience === "group" ? groups.find((item) => item.id === groupId) : undefined;
  // Message validé, présenté en aperçu avant confirmation : un envoi ne peut pas être annulé.
  const [pending, setPending] = useState<MessageFormValues | null>(null);
  const recipientCount = group?.studentCount ?? recipients.length;
  const [showTemplates, setShowTemplates] = useState(false);
  const [choosing, setChoosing] = useState<NotificationAudience | null>(null);
  // Le public et sa sélection changent ensemble : fermer le panneau ne modifie rien.
  const select = (
    selection: { recipients: Recipient[]; groupId: string },
    target: NotificationAudience,
  ) => {
    form.setValue("audience", target, { shouldDirty: true });
    form.setValue("recipients", selection.recipients, { shouldDirty: true });
    form.setValue("groupId", selection.groupId, { shouldDirty: true });
    form.clearErrors(["recipients", "groupId"]);
    setChoosing(null);
  };

  const sending = useMutation({
    mutationFn: (values: MessageFormValues) => notificationApi.send(toMessagePayload(values)),
    onSuccess: async ({ id }) => {
      toast.success("Message enregistré, envoi en cours.");
      await queryClient.invalidateQueries({ queryKey: notificationKeys.messages() });
      await navigate(messagePath(id));
    },
    onError: (error) => {
      setPending(null);
      toast.error(getApiErrorMessage(error, "Le message n'a pas pu être envoyé."));
    },
  });

  return (
    <FormProvider {...form}>
      <form
        id={messageFormId}
        ref={formRef}
        className="card bg-base-100 shadow-sm"
        onSubmit={(event) => void form.handleSubmit(setPending, showFormErrors)(event)}
        noValidate
      >
        <div className="card-body flex-1 gap-4">
          <AudienceSelection groups={groups} />
          <ContentFields
            variables={availableVariables(audience, group)}
            multipleRecipients={recipientCount > 1}
            actions={
              <>
                <button
                  type="button"
                  className="btn btn-outline btn-primary btn-sm"
                  onClick={() => setShowTemplates(true)}
                >
                  <FileText className="size-4" aria-hidden="true" />
                  Choisir le modèle
                </button>
                <AudienceDropdown onChoose={setChoosing} />
              </>
            }
          />
        </div>
      </form>
      {choosing === "group" && (
        <GroupDrawer
          groups={groups}
          initialGroupId={audience === "group" ? groupId : ""}
          onConfirm={(id) => select({ recipients: [], groupId: id }, "group")}
          onClose={() => setChoosing(null)}
        />
      )}
      {(choosing === "students" || choosing === "teachers") && (
        <RecipientsDrawer
          audience={choosing}
          initialSelection={audience === choosing ? recipients : []}
          onConfirm={(selection) => select({ recipients: selection, groupId: "" }, choosing)}
          onClose={() => setChoosing(null)}
        />
      )}
      {showTemplates && <TemplateLibraryModal onClose={() => setShowTemplates(false)} />}
      {pending && (
        <Modal
          title="Aperçu avant envoi"
          leftLabel="Modifier"
          rightLabel="Envoyer"
          modalBoxStyle="max-w-2xl"
          isSubmitting={sending.isPending}
          onLeftClick={() => setPending(null)}
          onRightClick={() => sending.mutate(pending)}
        >
          <div className="flex flex-col gap-3 py-4">
            <p>Nombre de destinataires : {formatNumber(recipientCount)}</p>
            <p className="text-sm text-base-content/70">
              E-mail tel qu'il sera reçu, ici pour un destinataire fictif.
            </p>
            <MessagePreview values={pending} />
          </div>
        </Modal>
      )}
    </FormProvider>
  );
};

export default MessageForm;
