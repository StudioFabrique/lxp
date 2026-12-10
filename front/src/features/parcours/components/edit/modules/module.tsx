import useNewModule from "./useNewModule";
import DuplicateModuleModal from "./duplicate-module-modal";
import ModuleHeader from "./ModuleHeader";
import ModuleGrid from "./ModuleGrid";
import ModuleForm from "./ModuleForm";
import ModuleDrawer from "./ModuleDrawer";
import Modal from "../../../../../components/UI/modal/modal";
import { createPortal } from "react-dom";
import {
  Dispatch,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
} from "react";
import ErrorStatePlaceholder from "../../../../../components/UI/error-state-placeholder";
import { AuthContext } from "../../../../../store/AuthProvider";
import { isTeacherUser } from "../../../../../utils/helpers/user-role";
import ModifiedFieldsProvider from "../../../../../components/form/ModifiedFieldsProvider";
import ModalSubject from "../../../../../components/UI/modal/modal-subject";
import DeletionImpactList from "../../../../../components/UI/modal/DeletionImpactList";

type Props = {
  setModuleFormOpened: Dispatch<SetStateAction<boolean>>;
  /** Emplacement à droite du titre de l'étape où afficher les actions (sinon, au-dessus de la grille). */
  titleActionsTarget?: HTMLElement | null;
};

/**
 * Module Component - Main container for module management in a parcours
 *
 * This component orchestrates:
 * - Module display in a grid
 * - Module creation form
 * - Module duplication from other parcours
 * - Module deletion with confirmation
 *
 * All business logic is delegated to the useNewModule hook,
 * while UI is split into focused sub-components for better maintainability.
 *
 * @returns JSX.Element - The complete module management interface
 */
export default function ModuleComponent({
  setModuleFormOpened,
  titleActionsTarget = null,
}: Readonly<Props>) {
  const { user } = useContext(AuthContext);
  const {
    currentSkills,
    register,
    control,
    hasChanges,
    errors,
    handleCancelDeletion,
    handleCancelForm,
    handleCreateNewModule,
    handleCloseDuplicateModal,
    handleCopyModule,
    handleDeleteModule,
    handleDuplicateModule,
    handleSubmit,
    handleSubmitDuplicateModule,
    handleSubmitUpdateModule,
    handleUpdateModule,
    id,
    isLoading,
    error,
    reloadModules,
    isSubmittingModule,
    isAssigningContacts,
    isAssigningSkills,
    removingContact,
    removingSkill,
    lockedContactId,
    highlightedModuleId,
    sourceModules,
    mode,
    moduleToDuplicate,
    moduleToDelete,
    modules,
    parcours,
    existingModuleImage,
    showDeleteModal,
    showForm,
    handleAssignContacts,
    handleAssignSkills,
    handleRemoveContact,
    handleRemoveSkill,
    setModuleImageFile,
  } = useNewModule();

  const submitFunction = useMemo(() => {
    if (mode === "create") {
      return handleSubmit;
    } else if (mode === "edit" && moduleToDuplicate) {
      return handleSubmitDuplicateModule;
    }
    return handleSubmitUpdateModule;
  }, [
    mode,
    moduleToDuplicate,
    handleSubmitUpdateModule,
    handleSubmit,
    handleSubmitDuplicateModule,
  ]);

  const isEditingModule = showForm && mode === "edit" && !moduleToDuplicate;
  const formProps = {
    hasChanges,
    register,
    errors,
    isSubmitting: isSubmittingModule,
    existingImage: existingModuleImage,
    onSetFile: setModuleImageFile,
    onSubmit: submitFunction,
    onCancel: handleCancelForm,
  };

  const moduleHeader = (
    <ModuleHeader
      showForm={showForm}
      parcoursId={parcours?.id}
      onCreateNew={handleCreateNewModule}
      onAddExisting={handleDuplicateModule}
      isSubmitting={isSubmittingModule}
    />
  );
  // Liste vide : les actions passent dans le cadre de l'état vide (voir ModuleGrid).
  const isModuleListEmpty = !isLoading && modules.length === 0;

  useEffect(() => {
    setModuleFormOpened(showForm);
  }, [setModuleFormOpened, showForm]);

  useEffect(
    () => () => {
      setModuleFormOpened(false);
    },
    [setModuleFormOpened],
  );

  return (
    <>
      {/* Main content area */}
      <div className="flex flex-col gap-y-4">
        {/* Header with action buttons */}
        {isModuleListEmpty
          ? null
          : titleActionsTarget
            ? createPortal(moduleHeader, titleActionsTarget)
            : moduleHeader}

        {/* Module grid display */}
        {error && !parcours && !isLoading ? (
          <ErrorStatePlaceholder
            title="Les modules associés n'ont pas pu être chargés"
            description={error}
            onRetry={() => void reloadModules()}
          />
        ) : <ModuleGrid
          modules={modules}
          isLoading={isLoading}
          parcoursContacts={parcours?.contacts ?? []}
          parcoursSkills={parcours?.bonusSkills ?? []}
          isAssigningContacts={isAssigningContacts}
          isAssigningSkills={isAssigningSkills}
          removingContact={removingContact}
          removingSkill={removingSkill}
          lockedContactId={lockedContactId}
          highlightedModuleId={highlightedModuleId}
          emptyStateHeader={moduleHeader}
          emptyMessage={
            isTeacherUser(user) ? "Aucun module affecté" : "Aucun module trouvé"
          }
          onUpdate={handleUpdateModule}
          onDelete={showDeleteModal}
          onAssignContacts={handleAssignContacts}
          onAssignSkills={handleAssignSkills}
          onRemoveContact={handleRemoveContact}
          onRemoveSkill={handleRemoveSkill}
        />}

        {/* Hors du fondu d'apparition de la page : il enfermerait la modale sous la barre latérale
            quand elle s'ouvre dès l'arrivée (`?create=true`). */}
        <ModifiedFieldsProvider control={control} enabled={isEditingModule}>
          {showForm &&
            createPortal(
              <Modal
                title={
                  mode === "create"
                    ? "Créer un module"
                    : isEditingModule
                      ? "Informations générales"
                      : "Ajouter un module existant"
                }
                modalBoxStyle="flex max-h-[92dvh] w-11/12 max-w-6xl flex-col overflow-hidden px-5 pt-5 pb-0 sm:px-7 sm:pt-7"
                dialogAdditionalClass="z-[70]"
              >
                <ModuleForm
                  {...formProps}
                  mode={mode}
                  duplicatedSkills={
                    moduleToDuplicate ? (currentSkills ?? []) : undefined
                  }
                />
              </Modal>,
              document.body,
            )}
        </ModifiedFieldsProvider>
      </div>

      {/* Deletion confirmation modal */}
      {moduleToDelete ? (
        <Modal
          title="Suppression du module"
          leftLabel="Annuler"
          rightLabel="Supprimer"
          onRightClick={handleDeleteModule}
          onLeftClick={handleCancelDeletion}
        >
          <p className="py-4">
            Le module «&nbsp;<ModalSubject>{moduleToDelete.title}</ModalSubject>&nbsp;» sera définitivement
            supprimé, ainsi que :
          </p>
          <DeletionImpactList type="module" id={moduleToDelete.id!} />
        </Modal>
      ) : null}

      {/* Duplicate warning modal */}
      <DuplicateModuleModal
        onContinue={handleDuplicateModule}
        onClose={handleCloseDuplicateModal}
      />

      {/* Module selection drawer for duplication */}
      <ModuleDrawer
        sourceModules={sourceModules}
        currentParcoursId={+id!}
        onCopyModule={handleCopyModule}
      />
    </>
  );
}
