import { useContext } from "react";
import { Pencil } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";

import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import { useParcoursModules } from "../../../hooks/useParcoursModules";
import { AuthContext } from "../../../../../store/AuthProvider";
import { getModulesLabel } from "../../../../../utils/helpers/user-role";
import ModuleCard from "../modules/ModuleCard";

interface ParcoursPreviewModulesProps {
  onEdit: (id: number) => void;
}

const ParcoursPreviewModules = (props: ParcoursPreviewModulesProps) => {
  const { id } = useParams();
  const { modules } = useParcoursModules(Number(id));
  const { user } = useContext(AuthContext);
  const [, setSearchParams] = useSearchParams();

  const handleEditModules = () => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("step", "4");
      next.delete("moduleId");
      next.delete("create");
      return next;
    });
    props.onEdit(4);
  };

  return (
    <BoxWrapper>
      <span className="w-full flex justify-between items-center">
        <h2 className="text-xl font-bold">
          {getModulesLabel(user, "Liste des modules")}
        </h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square text-primary"
          onClick={handleEditModules}
          aria-label="Modifier la liste des modules"
        >
          <span className="size-5">
            <EditIcon />
          </span>
        </button>
      </span>
      {modules.length === 0 ? (
        <p className="text-sm text-base-content/60">
          Aucun module ajouté à ce parcours.
        </p>
      ) : (
        <section className="grid grid-cols-1 auto-rows-fr gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) =>
            module.id == null ? null : (
              <ModuleCard
                key={module.id}
                module={{
                  id: module.id,
                  title: module.title,
                  description: module.description,
                  quizInstructions: module.quizInstructions,
                  duration: module.duration,
                  thumb: module.thumb ?? null,
                  contacts: module.contacts,
                  skills: module.bonusSkills,
                }}
                headerAction={
                  <Link
                    to={`?step=4&moduleId=${module.id}`}
                    onClick={() => props.onEdit(4)}
                    className="btn btn-square btn-sm border-0 bg-base-100/90 text-base-content shadow-sm tooltip tooltip-left transition hover:scale-110 hover:bg-primary hover:text-primary-content"
                    data-tip="Modifier le module"
                    aria-label={`Modifier le module ${module.title}`}
                  >
                    <Pencil className="size-[1.2em]" />
                  </Link>
                }
              />
            ),
          )}
        </section>
      )}
    </BoxWrapper>
  );
};

export default ParcoursPreviewModules;
