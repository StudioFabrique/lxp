import InheritedItems from "../../../../../../src/components/shared/inherited-items/inherited-items";
import InheritedTextList from "../../../../../../src/components/shared/inherited-items/inherited-text-list";
import NotSelectedContacts from "./not-selected-contacts";
import Contact from "../../../../../../src/utils/interfaces/contact";
import { useCallback, useEffect, useMemo, useState } from "react";
import { autoSubmitTimer } from "../../../../../config/auto-submit-timer";
import { useParcoursContactsQuery } from "../../../hooks/useParcoursContactsQuery";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../../hooks/useParcoursQuery";
import { ListPlus, Users } from "lucide-react";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";

interface ContactsWithDrawerProps {
  loading: boolean;
  onSubmit: (items: Contact[]) => void;
  onAssignToModules: (contact: Contact) => void;
  readOnly?: boolean;
}

const ContactsWithDrawer = (props: ContactsWithDrawerProps) => {
  const { teamLabel } = useRoleLabels();
  const [submit, setSubmit] = useState<boolean>(false);
  const { data: availableContacts } = useParcoursContactsQuery();
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const [draftContacts, setDraftContacts] = useState<Contact[] | null>(null);
  const isSaving = submit || props.loading;
  const currentContacts = useMemo(
    () => draftContacts ?? parcours?.contacts ?? [],
    [draftContacts, parcours?.contacts],
  );

  const handleUpdateContacts = useCallback((contacts: Contact[]) => {
    setSubmit(true);
    setDraftContacts(contacts);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (submit) {
        props.onSubmit(currentContacts);
        setSubmit(false);
      }
    }, autoSubmitTimer);
    return () => clearTimeout(timer);
  }, [props, submit, currentContacts]);

  return (
    <>
      {availableContacts ? (
        <InheritedItems
          capitalize
          drawerId="add-contacts"
          drawerTitle="Ajouter des Contacts"
          title={teamLabel}
          emptyMessage="Aucun membre ajouté"
          emptyIcon={Users}
          loading={isSaving}
          initialList={availableContacts}
          selectedItems={currentContacts}
          property={["firstname", "lastname"]}
          onSubmit={handleUpdateContacts}
          isDisabled={props.readOnly || isSaving}
        >
          <InheritedTextList
            renderAction={(contact: Contact) =>
              props.readOnly ||
              !parcours?.modules.length ||
              (typeof contact.id === "number" &&
                parcours.modules.every((module) =>
                  module.contacts.some(({ id }) => id === contact.id),
                )) ? null : (
                <button
                  type="button"
                  disabled={isSaving}
                  className="btn btn-sm btn-ghost text-primary"
                  aria-label={`Affecter ${contact.firstname} ${contact.lastname} à plusieurs modules`}
                  onClick={() => props.onAssignToModules(contact)}
                >
                  <ListPlus className="size-4" />
                  Affecter à plusieurs modules
                </button>
              )
            }
          />
          <NotSelectedContacts />
        </InheritedItems>
      ) : null}
      {isSaving && (
        <output role="status" className="block mt-2 text-sm text-base-content/70">
          Enregistrement des membres « {teamLabel} » en cours…
        </output>
      )}
    </>
  );
};

export default ContactsWithDrawer;
