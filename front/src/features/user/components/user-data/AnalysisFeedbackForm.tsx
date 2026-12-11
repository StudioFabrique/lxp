import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { analysisFeedbackSchema } from "../../feedback.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { MessageSquareText } from "lucide-react";
import Modal from "../../../../components/UI/modal/modal";
import { indicatorsApi } from "../../api/indicators.api";
import type {
  AnalysisFeedbackInput,
  IndicatorsPrediction,
  PredictionOutcome,
} from "../../interfaces/indicators";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { EMPTY_FORM_REASON } from "../../../../components/form/save-block-reasons";

export const VERDICT_LABELS = {
  appropriate: "Analyse pertinente",
  overestimated: "Risque surestimé",
  underestimated: "Risque sous-estimé",
  uncertain: "Je ne peux pas encore me prononcer",
};

export default function AnalysisFeedbackForm({
  prediction,
  hasExistingFeedback = false,
}: Readonly<{
  prediction: IndicatorsPrediction;
  hasExistingFeedback?: boolean;
}>) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const form = useForm({
    resolver: zodResolver(analysisFeedbackSchema),
    defaultValues: { verdict: "", comment: "", actionTaken: "", outcome: "" },
  });
  const hasChanges = useHasFormChanges(form.control);
  const [verdict, setVerdict] = useFormField(form, "verdict");
  const [comment, setComment] = useFormField(form, "comment");
  const [actionTaken, setActionTaken] = useFormField(form, "actionTaken");
  const [outcome, setOutcome] = useFormField(form, "outcome");
  const mutation = useMutation({
    mutationFn: (input: AnalysisFeedbackInput) =>
      indicatorsApi.mutations.saveAnalysisFeedback(
        prediction.userId,
        prediction.analysisId!,
        input,
      ),
    onSuccess: () => {
      setHasSubmitted(true);
      setIsOpen(false);
      void queryClient.invalidateQueries({
        queryKey: ["analysis-history", prediction.userId],
      });
    },
  });
  if (!prediction.analysisId || hasExistingFeedback || hasSubmitted)
    return null;
  const submit = form.handleSubmit((values) => {
    if (mutation.isPending) return;
    mutation.mutate({
      verdict: values.verdict as AnalysisFeedbackInput["verdict"],
      comment: values.comment,
      actionTaken: values.actionTaken,
      ...(values.outcome
        ? { observedOutcome: values.outcome as PredictionOutcome }
        : {}),
    });
  }, showFormErrors);
  const resetForm = () => {
    mutation.reset();
    setVerdict("");
    setComment("");
    setActionTaken("");
    setOutcome("");
  };
  const close = () => {
    setIsOpen(false);
    resetForm();
  };
  return (
    <>
      <button
        type="button"
        className="btn btn-outline btn-primary btn-sm gap-2"
        onClick={() => setIsOpen(true)}
      >
        <MessageSquareText className="size-4" aria-hidden="true" />
        Donner mon avis
      </button>
      {isOpen ? (
        <Modal
          title="Votre retour sur cette analyse"
          onLeftClick={close}
          leftLabel="Fermer"
          closeButtonAtTop
          modalBoxStyle="w-11/12 max-w-2xl max-h-[90vh] overflow-y-auto"
        >
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            <p className="text-sm text-base-content/70">
              Votre retour aide à évaluer les analyses. L'amélioration du modèle
              nécessite des résultats observés et validés dans le temps.
            </p>
            <label className="flex flex-col gap-1">
              Votre avis *
              <select
                aria-invalid={Boolean(form.formState.errors.verdict)}
                className="select select-bordered w-full"
                required
                value={verdict}
                onChange={(e) => setVerdict(e.target.value as typeof verdict)}
              >
                <option value="">Choisir un avis</option>
                {Object.entries(VERDICT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Commentaire (facultatif)
              <textarea
                aria-invalid={Boolean(form.formState.errors.comment)}
                className="textarea textarea-bordered w-full"
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1">
              Accompagnement mis en place (facultatif)
              <textarea
                aria-invalid={Boolean(form.formState.errors.actionTaken)}
                className="textarea textarea-bordered w-full"
                maxLength={2000}
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1">
              Résultat final constaté après cette analyse
              <select
                aria-invalid={Boolean(form.formState.errors.outcome)}
                className="select select-bordered w-full"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as typeof outcome)}
              >
                <option value="">Pas encore connu</option>
                <option value="graduate">Réussite</option>
                <option value="fail">Échec</option>
                <option value="dropout">Abandon</option>
              </select>
            </label>
            {mutation.isError ? (
              <p role="alert" className="text-error">
                {isAxiosError(mutation.error)
                  ? (mutation.error.response?.data?.message ??
                    "Impossible d'enregistrer le retour.")
                  : "Impossible d'enregistrer le retour."}
              </p>
            ) : null}
            {mutation.isSuccess ? (
              <>
                <output className="block">Retour enregistré.</output>
                <button
                  type="button"
                  className="btn btn-ghost self-start"
                  onClick={resetForm}
                >
                  Ajouter un nouveau retour
                </button>
              </>
            ) : null}
            <DisabledReason
              reason={hasChanges ? undefined : EMPTY_FORM_REASON}
              position="left"
              className="self-end"
            >
              <button
                className="btn btn-primary self-end"
                disabled={
                  !hasChanges || mutation.isPending || mutation.isSuccess
                }
                type="submit"
              >
                {mutation.isPending
                  ? "Enregistrement…"
                  : "Enregistrer le retour"}
              </button>
            </DisabledReason>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
