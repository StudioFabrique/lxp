import { Link } from "react-router";
import { parcoursPublicationPath } from "../follow-up-form.paths";
import { formatTitle } from "../../../utils/helpers/text-helpers";

type Props = {
  drafts: Array<{ id: number; title: string }>;
};

/** Invite à publier un parcours depuis l'aperçu de son édition. */
const NoPublishedParcours = ({ drafts }: Props) => (
  <div className="flex flex-col gap-2 text-sm">
    <p>
      Aucun parcours publié pour cette formation.{" "}
      {drafts.length === 1 ? (
        <Link className="link link-info link-hover" to={parcoursPublicationPath(drafts[0].id)}>
          Publiez
        </Link>
      ) : (
        "Publiez"
      )}{" "}
      un parcours pour créer son formulaire.
    </p>
    {/* Avec plusieurs brouillons, on laisse choisir lequel publier. */}
    {drafts.length > 1 && (
      <ul className="flex flex-col gap-1">
        {drafts.map((draft) => (
          <li key={draft.id}>
            <Link className="link link-info link-hover" to={parcoursPublicationPath(draft.id)}>
              Publier {formatTitle(draft.title)}
            </Link>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default NoPublishedParcours;
