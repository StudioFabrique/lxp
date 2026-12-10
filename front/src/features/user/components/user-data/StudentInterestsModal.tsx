import { createPortal } from "react-dom";
import Modal from "../../../../components/UI/modal/modal";
import LinkPreview from "../../../profile/components/information/LinkPreview";
import type Hobby from "../../interfaces/hobby";
import type { Link } from "../../interfaces/link";

type Props = {
  hobbies: Hobby[];
  links: Link[];
  onClose: () => void;
};

export default function StudentInterestsModal({
  hobbies,
  links,
  onClose,
}: Readonly<Props>) {
  // Hors de la bannière, qui rognerait la modale.
  return createPortal(
    <Modal
      title="Passions et liens"
      leftLabel="Fermer"
      onLeftClick={onClose}
      modalBoxStyle="max-w-xl text-base-content"
    >
      <div className="flex flex-col gap-5 py-4">
        {hobbies.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h4 className="font-bold">Passions</h4>
            <ul className="flex flex-wrap gap-2">
              {hobbies.map((hobby) => (
                <li
                  key={hobby._id ?? hobby.title}
                  className="rounded-lg border border-base-300 bg-base-200 px-3 py-1.5 text-sm"
                >
                  {hobby.title}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {links.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h4 className="font-bold">Liens</h4>
            <ul className="flex flex-col gap-2">
              {links.map((link) => (
                <li
                  key={link._id ?? link.url}
                  className="rounded-lg border border-base-300 bg-base-200 px-3 py-2"
                >
                  <LinkPreview link={link} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </Modal>,
    document.body,
  );
}
