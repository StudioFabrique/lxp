import { useState } from "react";
import { Heart } from "lucide-react";
import LinkPreview from "../../../profile/components/information/LinkPreview";
import { formatNumber } from "../../../../utils/helpers/format-number";
import type User from "../../../../utils/interfaces/user";
import StudentInterestsModal from "./StudentInterestsModal";

const SHOWN = 3;

/** Premières passions et premiers liens de l'apprenant, au bas de sa bannière ; le reste s'ouvre dans une modale. */
export default function StudentInterests({
  student,
}: Readonly<{ student: User }>) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const hobbies = student.hobbies ?? [];
  // Seules les adresses web sont cliquables sans risque.
  const links = (student.links ?? []).filter((link) =>
    /^https?:\/\//i.test(link.url),
  );
  if (hobbies.length === 0 && links.length === 0) return null;

  const hidden =
    Math.max(0, hobbies.length - SHOWN) + Math.max(0, links.length - SHOWN);

  return (
    <div className="flex flex-col items-center gap-2">
      {hobbies.length > 0 ? (
        <ul
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Passions"
        >
          {hobbies.slice(0, SHOWN).map((hobby) => (
            <li
              key={hobby._id ?? hobby.title}
              className="badge badge-lg gap-1.5 border-base-300 bg-base-100 text-base-content"
            >
              <Heart className="size-3.5 text-primary" aria-hidden="true" />
              {hobby.title}
            </li>
          ))}
        </ul>
      ) : null}
      {links.length > 0 ? (
        <ul
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Liens"
        >
          {links.slice(0, SHOWN).map((link) => (
            <li
              key={link._id ?? link.url}
              className="max-w-56 rounded-field bg-base-100 px-3 py-1"
            >
              <LinkPreview link={link} />
            </li>
          ))}
        </ul>
      ) : null}
      {hidden > 0 ? (
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setIsModalOpen(true)}
        >
          Voir plus ({formatNumber(hidden)})
        </button>
      ) : null}
      {isModalOpen ? (
        <StudentInterestsModal
          hobbies={hobbies}
          links={links}
          onClose={() => setIsModalOpen(false)}
        />
      ) : null}
    </div>
  );
}
