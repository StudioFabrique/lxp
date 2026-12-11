import { useState } from "react";
import { createPortal } from "react-dom";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import Modal from "../../../../components/UI/modal/modal";
import { formatNumber } from "../../../../utils/helpers/format-number";
import type {
  OnboardingStep,
  OnboardingStepId,
} from "./build-onboarding-steps";
import OnboardingStepList from "./onboarding-step-list";

type Props = {
  steps: OnboardingStep[];
  onCreateFormation: () => void;
  onCreateParcours: () => void;
  /** Passe une étape optionnelle : elle disparaît de la liste. */
  onSkip: (id: OnboardingStepId) => void;
};

export default function OnboardingChecklist({
  steps,
  onCreateFormation,
  onCreateParcours,
  onSkip,
}: Readonly<Props>) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const requiredSteps = steps.filter((step) => !step.isOptional);
  const doneCount = requiredSteps.filter((step) => step.isDone).length;
  const currentStepId = steps.find(
    (step) => !step.isDone && !step.isLocked,
  )?.id;
  // La carte ne montre que l'étape à faire ; la liste complète s'ouvre dans une modale.
  const remainingCount = steps.filter((step) => !step.isDone).length;
  const canCollapse = remainingCount > 1 && currentStepId !== undefined;
  const visibleSteps = canCollapse
    ? steps.filter((step) => step.id === currentStepId)
    : steps;

  return (
    <BoxWrapper
      className="gap-4 p-5"
      data-chatbot-target="onboarding-checklist"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-bold text-primary">Bien démarrer</h3>
          <div className="flex items-center gap-3">
            <p className="text-sm text-base-content/80">
              {formatNumber(doneCount)} étape{doneCount > 1 ? "s" : ""} sur{" "}
              {formatNumber(requiredSteps.length)}
            </p>
            {canCollapse && (
              <button
                type="button"
                className="btn btn-ghost btn-xs text-base-content/80"
                aria-haspopup="dialog"
                onClick={() => setIsModalOpen(true)}
              >
                Tout afficher
              </button>
            )}
          </div>
        </div>
        <progress
          className="progress progress-primary w-full"
          value={doneCount}
          max={requiredSteps.length}
          aria-label="Progression de la mise en route"
        />
      </div>

      <OnboardingStepList
        steps={steps}
        visibleSteps={visibleSteps}
        currentStepId={currentStepId}
        isChatbotTarget
        onCreateFormation={onCreateFormation}
        onCreateParcours={onCreateParcours}
        onSkip={onSkip}
      />

      {isModalOpen &&
        createPortal(
          <Modal
            title="Bien démarrer"
            closeButtonAtTop
            onLeftClick={() => setIsModalOpen(false)}
            modalBoxStyle="max-w-3xl"
          >
            <OnboardingStepList
              steps={steps}
              visibleSteps={steps}
              currentStepId={currentStepId}
              // Ces actions ouvrent leur propre modale : celle-ci se ferme d'abord.
              onCreateFormation={() => {
                setIsModalOpen(false);
                onCreateFormation();
              }}
              onCreateParcours={() => {
                setIsModalOpen(false);
                onCreateParcours();
              }}
              onSkip={onSkip}
            />
          </Modal>,
          document.body,
        )}
    </BoxWrapper>
  );
}
