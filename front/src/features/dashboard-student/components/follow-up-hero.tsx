import { ClipboardList, GraduationCap, RocketIcon } from "lucide-react";
import { Link } from "react-router";
import defaultImage from "../../../assets/images/module-default.jpg";
import ImageHeader from "../../../components/image-header/image-header";
import { normalizeImageSource } from "../../../utils/images/image-source";
import type { PendingFollowUpForm } from "../../follow-up-form/follow-up-form.types";
import ParcoursStatistiques from "./parcours-statistiques/parcours-statistiques";

/** Prend la place de la carte de reprise lorsqu'un parcours terminé attend son formulaire de suivi. */
const FollowUpHero = ({ form }: { form: PendingFollowUpForm }) => (
  <div className="flex flex-col gap-2 xl:flex-row">
    <div className="min-w-0 flex-1">
      <ImageHeader
        imageUrl={normalizeImageSource(form.image) ?? defaultImage}
        title={form.parcoursTitle}
        titleIcon={<RocketIcon className="stroke-white w-5" />}
        subTitle={form.formationTitle}
        subTitleIcon={<GraduationCap className="stroke-white w-5" />}
        hidePublished
        titlePosition="top"
        bottomAction={
          <Link
            to={`/student/follow-up/${form.formId}`}
            className="btn btn-primary ml-auto h-auto min-h-12 max-w-full py-2"
          >
            <ClipboardList className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 whitespace-normal">Répondre au formulaire de suivi</span>
          </Link>
        }
      />
    </div>
    <ParcoursStatistiques parcoursId={form.parcoursId} />
  </div>
);

export default FollowUpHero;
