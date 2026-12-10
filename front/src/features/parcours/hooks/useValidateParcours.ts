import { useCallback } from "react";
import { testParcoursStep } from "../helpers/parcours-steps-validation";
import { useParams } from "react-router";
import { useParcoursQuery } from "./useParcoursQuery";
import { useParcoursSkills } from "./useParcoursSkills";
import { useParcoursGroupsQuery } from "./useParcoursGroupsQuery";
import { useParcoursModules } from "./useParcoursModules";

/** `enabled: false` évite de lire les groupes pour qui ne peut pas publier. */
const useValidateParcours = (enabled = true) => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const parcoursId = id ? Number(id) : 0;
  const { skills } = useParcoursSkills(parcoursId);
  const { modules } = useParcoursModules(parcoursId);
  const { data: groups = [], isPending: areGroupsPending } =
    useParcoursGroupsQuery(parcoursId, enabled);

  const validateParcours = useCallback(() => {
    return testParcoursStep({
      infos: {
        title: parcours?.title ?? "",
        startDate: parcours?.startDate ?? "",
        endDate: parcours?.endDate ?? "",
      },
      tags: parcours?.tags ?? [],
      contacts: parcours?.contacts ?? [],
      objectives: parcours?.objectives ?? [],
      skills,
      modules,
      groups,
    });
  }, [groups, modules, parcours, skills]);

  // Valider avant la fin des lectures signalerait des manques qui n'en sont pas.
  return { validateParcours, isReady: !areGroupsPending };
};

export default useValidateParcours;
