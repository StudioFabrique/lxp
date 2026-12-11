import { ContactIcon } from "lucide-react";
import Contact from "../../../../../src/utils/interfaces/contact";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import { getContactFullName } from "../../../../utils/helpers/contact-full-name";
import {
  SIDEBAR_LIMIT_ATTRIBUTE,
  SIDEBAR_LIMIT_STRICT,
} from "../../hooks/use-sidebar-bottom-limit";
import { useRoleLabels } from "../../../role/hooks/useRoleLabels";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

type ContactsProps = {
  contacts: Contact[];
};

const Contacts = ({ contacts }: ContactsProps) => {
  const { teamLabel } = useRoleLabels();
  return (
    <BoxWrapper
      {...{ [SIDEBAR_LIMIT_ATTRIBUTE]: SIDEBAR_LIMIT_STRICT }}
      className="w-full"
    >
      <div className="flex flex-col gap-2 p-2">
        <div className="flex gap-2">
          <ContactIcon />
          <h3 className="text-xl font-bold">{teamLabel}</h3>
        </div>
        {contacts.length > 0 ? (
          <ul className="list-disc pl-5">
            {contacts.map((contact) => (
              <li key={contact.id} className="capitalize">
                {getContactFullName(contact)}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyStatePlaceholder title="Aucun membre dans l’équipe" icon={ContactIcon} withBorder={false} compact />
        )}
      </div>
    </BoxWrapper>
  );
};

export default Contacts;
