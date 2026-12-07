import { useContext } from "react";
import { Mail, Phone, Users } from "lucide-react";
import { AuthContext } from "../../../../store/AuthProvider";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";
import { AbilityContext } from "../../../../rbac/AbilityProvider";
import { getContactFullName } from "../../../../utils/helpers/contact-full-name";
import CollapsibleSection from "./collapsible-section";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import { useRoleLabels } from "../../../role/hooks/useRoleLabels";

type ContactsProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const Contacts = ({ open, onOpenChange }: ContactsProps) => {
  const { teamLabel } = useRoleLabels();
  const { user } = useContext(AuthContext);
  const ability = useContext(AbilityContext);
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const contacts = parcours?.contacts ?? [];

  if (contacts.length === 0) return null;

  const previewContacts = contacts.slice(0, 2);
  const remainingContacts = contacts.length - previewContacts.length;

  const contactsList = contacts.map((contact) => (
    <div
      key={contact.id}
      className="flex flex-col bg-base-200 border border-base-300 p-4 rounded-lg text-base-content"
    >
      <p className="capitalize font-bold text-secondary">
        {getContactFullName(contact)}
      </p>
      <span className="text-xs flex flex-col items-start opacity-80">
        {contact.email && (
          <p className="flex gap-x-2 items-center">
            <Mail className="w-3 h-3" /> {contact.email ?? "Non renseigné"}
          </p>
        )}
        {user &&
        contact.phone &&
        ability.can("update", "parcours") &&
        parcours?.canManage !== false ? (
          <div className="flex items-center gap-x-2">
            <Phone className="w-3 h-3" />
            <p>{contact.phone ?? "Non renseigné"}</p>
          </div>
        ) : null}
      </span>
    </div>
  ));

  return (
    <BoxWrapper className="h-auto gap-0 overflow-hidden p-0">
      <CollapsibleSection
        title={teamLabel}
        icon={<Users className="size-5 shrink-0" aria-hidden="true" />}
        className="bg-transparent"
        defaultOpen={contacts.length <= 2}
        fillHeight={contacts.length > 3}
        open={open}
        onOpenChange={onOpenChange}
        preview={
          <span className="flex min-w-0 flex-col gap-1.5 text-sm">
            {previewContacts.map((contact, index) => (
              <span
                key={contact.id}
                className="flex min-w-0 items-center justify-between gap-3"
              >
                <span className="truncate font-semibold text-secondary">
                  {getContactFullName(contact)}
                </span>
                {index === previewContacts.length - 1 &&
                remainingContacts > 0 ? (
                  <span className="shrink-0 text-xs opacity-60">
                    +{remainingContacts}
                  </span>
                ) : null}
              </span>
            ))}
          </span>
        }
      >
        <div className="flex flex-col gap-y-2">
          {contactsList}
        </div>
      </CollapsibleSection>
    </BoxWrapper>
  );
};

export default Contacts;
