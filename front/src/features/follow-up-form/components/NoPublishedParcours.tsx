import { Link } from "react-router";
import { parcoursPublicationPath } from "../follow-up-form.paths";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import { Rocket } from "lucide-react";

type Props = {
  drafts: Array<{ id: number; title: string }>;
};

/** Invite à publier un parcours depuis l'aperçu de son édition. */
const NoPublishedParcours = ({ drafts }: Props) => (
  <EmptyStatePlaceholder
    compact
    withBorder={false}
    icon={Rocket}
    title="Aucun parcours publié pour cette formation"
  >
    <div className="flex flex-col items-center gap-2 text-sm">
      <p>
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
  </EmptyStatePlaceholder>
);

export default NoPublishedParcours;
