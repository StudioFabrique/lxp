import Contact from "../../../../../../src/utils/interfaces/contact";
import ContactItem from "../informations/contact-item";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";

interface ContactListProps {
  contactsList: Contact[];
}

const ContactsList = (props: ContactListProps) => {
  const { teamLabel } = useRoleLabels();
  if (props.contactsList.length === 0) {
    return (
      <p className="text-sm text-base-content/60">
        Aucun membre « {teamLabel} » renseigné
      </p>
    );
  }

  return (
    <ul className="divide-y divide-base-300">
      {props.contactsList.map((contact) => (
        <li key={contact.id} className="py-2 first:pt-0 last:pb-0">
          <ContactItem user={contact} />
        </li>
      ))}
    </ul>
  );
};

export default ContactsList;
