import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router";
import { toast } from "react-hot-toast";
import { autoSaveToastId } from "../../../../../config/auto-submit-timer";

import ParcoursInformationsForm from "./parcours-informations-form";
import VirtualClass from "../../../../../../src/components/virtual-class";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import DatesSelecter from "../../../../../components/UI/dates-selecter/dates-selecter.component";

import Tag from "../../../../../../src/utils/interfaces/tag";
import ContactsWithDrawer from "./contacts-with-drawer";
import Contact from "../../../../../../src/utils/interfaces/contact";
import TagsWithDrawer from "./tags-with-drawer";
import useInfosService from "../../../hooks/useInfosService";
import { useParcoursQuery } from "../../../hooks/useParcoursQuery";
import { useUpdateParcours } from "../../../hooks/useUpdateParcours";
import { AuthContext } from "../../../../../store/AuthProvider";
import { isTeacherUser } from "../../../../../utils/helpers/user-role";
import AssignContactsToModulesModal from "./assign-contacts-to-modules-modal";
import { useAssignModuleContacts } from "../../../hooks/useAssignModuleContacts";
import { useParcoursContactsQuery } from "../../../hooks/useParcoursContactsQuery";
import { CREATED_CONTACT_PARAM } from "../../../helpers/parcours-contact-creation";

type Props = {
  parcoursId: string;
};

const ParcoursInformations: FC<Props> = ({ parcoursId }) => {
  const { user } = useContext(AuthContext);
  const readOnly = isTeacherUser(user);
  const numericParcoursId = Number(parcoursId);
  const { data: parcours } = useParcoursQuery(numericParcoursId);
  const { mutateAsync: updateParcours } = useUpdateParcours(numericParcoursId);
  const [contactsToAssign, setContactsToAssign] = useState<Contact[]>([]);

  const parcoursStartDate = parcours?.startDate ?? "";
  const parcoursEndDate = parcours?.endDate ?? "";
  const {
    loadingContacts,
    loadingTags,
    updateParcoursContacts,
    updateParcoursTags,
  } = useInfosService(numericParcoursId);
  const assignContactsMutation = useAssignModuleContacts(numericParcoursId);
  const parentTags = (parcours?.formation.tags ?? []).map((item) =>
    "tag" in item ? (item.tag as Tag) : item,
  );

  const updateDates = useCallback(
    async (startDate: string, endDate: string) => {
      try {
        const data = await updateParcours({
          startDate,
          endDate,
        });
        if (!data.success) throw new Error(data.message);
        toast.success(data.message, { id: autoSaveToastId });
      } catch (error) {
        toast.error("Erreur lors de la mise à jour des dates");
        throw error;
      }
    },
    [updateParcours],
  );

  const handleUpdateContacts = useCallback(
    async (updatedContacts: Contact[]) => {
      const currentContactIds = new Set(
        (parcours?.contacts ?? []).flatMap(({ id }) =>
          typeof id === "number" ? [id] : [],
        ),
      );
      const addedContacts = updatedContacts.filter(
        ({ id }) => typeof id === "number" && !currentContactIds.has(id),
      );
      const success = await updateParcoursContacts(
        updatedContacts.flatMap((contact) =>
          contact.id === undefined ? [] : [contact.id],
        ),
      );
      if (success && addedContacts.length > 0 && parcours?.modules.length) {
        setContactsToAssign(addedContacts);
      }
    },
    [parcours?.contacts, parcours?.modules, updateParcoursContacts],
  );

  // Retour de la création d'un contact : il rejoint l'équipe du parcours sans autre geste.
  const [searchParams, setSearchParams] = useSearchParams();
  const createdContactId = searchParams.get(CREATED_CONTACT_PARAM);
  const { data: availableContacts } = useParcoursContactsQuery();
  const handledCreatedContactRef = useRef<string | null>(null);
  useEffect(() => {
    if (!createdContactId || !parcours || readOnly) return;
    if (handledCreatedContactRef.current === createdContactId) return;
    // La liste des contacts se recharge après la création : on attend qu'il y figure.
    const createdContact = availableContacts?.find(
      ({ idMdb }) => idMdb === createdContactId,
    );
    if (!createdContact) return;
    handledCreatedContactRef.current = createdContactId;
    setSearchParams(
      (currentParams) => {
        const nextParams = new URLSearchParams(currentParams);
        nextParams.delete(CREATED_CONTACT_PARAM);
        return nextParams;
      },
      { replace: true },
    );
    const alreadyInTeam = parcours.contacts.some(
      ({ id }) => id === createdContact.id,
    );
    if (!alreadyInTeam) {
      void handleUpdateContacts([...parcours.contacts, createdContact]);
    }
  }, [
    availableContacts,
    createdContactId,
    handleUpdateContacts,
    parcours,
    readOnly,
    setSearchParams,
  ]);

  const handleAssignContactsToModules = async (moduleIds: number[]) => {
    const contactIds = contactsToAssign.flatMap(({ id }) =>
      typeof id === "number" ? [id] : [],
    );
    try {
      await assignContactsMutation.mutateAsync({ moduleIds, contactIds });
      return true;
    } catch {
      return false;
    }
  };

  /**
   * met à jour la liste des tags associés au parcours dans la bdd
   */
  const handleUpdateTags = useCallback(
    (tags: Array<Tag>) => {
      updateParcoursTags(tags.map((item) => item.id));
    },
    [updateParcoursTags],
  );

  // Callback pour soumettre les dates du parcours
  const submitDates = useCallback(
    (dates: { startDate: string; endDate: string }) => {
      return updateDates(dates.startDate, dates.endDate);
    },
    [updateDates],
  );

  const saveVirtualClass = async (url: string) => {
    try {
      const data = await updateParcours({ virtualClass: url });
      if (!data.success) throw new Error(data.message);
      toast.success(data.message, { id: autoSaveToastId });
    } catch (error) {
      toast.error("Le lien vers la classe virtuelle n'a pas été mis à jour");
      throw error;
    }
  };

  return (
    <div className="flex flex-col gap-y-4">
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-8">
        <BoxWrapper>
          <div className="flex flex-col gap-y-8" id="parcours-field-title">
            <ParcoursInformationsForm
              parcoursId={parcoursId}
              readOnly={readOnly}
            />
            <div id="parcours-field-dates">
              <DatesSelecter
                startDateProp={parcoursStartDate}
                endDateProp={parcoursEndDate}
                label="Dates de parcours"
                onSubmitDates={submitDates}
                // Les dates sont figées dès la publication (règle également appliquée par l'API).
                disabled={readOnly || Boolean(parcours?.isPublished)}
              />
              {parcours?.isPublished && !readOnly ? (
                <p className="mt-2 text-xs text-base-content/70">
                  Les dates d'un parcours publié ne sont plus modifiables.
                </p>
              ) : null}
            </div>
            <VirtualClass
              onSave={saveVirtualClass}
              value={parcours?.virtualClass ?? ""}
              disabled={readOnly}
            />
          </div>
        </BoxWrapper>
        <div className="flex flex-col gap-y-8">
          <BoxWrapper id="parcours-field-contacts">
            <ContactsWithDrawer
              loading={loadingContacts}
              onSubmit={handleUpdateContacts}
              onAssignToModules={(contact) => setContactsToAssign([contact])}
              readOnly={readOnly}
            />
          </BoxWrapper>
          <BoxWrapper id="parcours-field-tags">
            <TagsWithDrawer
              loading={loadingTags}
              onSubmit={handleUpdateTags}
              tags={parentTags}
            />
          </BoxWrapper>
        </div>
      </div>
      {contactsToAssign.length > 0 && parcours?.modules.length ? (
        <AssignContactsToModulesModal
          contacts={contactsToAssign}
          modules={parcours.modules.flatMap((module) =>
            typeof module.id === "number"
              ? [
                  {
                    id: module.id,
                    title: module.title,
                    contacts: module.contacts,
                  },
                ]
              : [],
          )}
          isSubmitting={assignContactsMutation.isPending}
          onClose={() => setContactsToAssign([])}
          onSubmit={handleAssignContactsToModules}
        />
      ) : null}
    </div>
  );
};

export default ParcoursInformations;
