import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type Group from "../../../../../src/utils/interfaces/group";
import {
  createGroupSchema,
  type GroupFormValues,
} from "../../group.schema";
import type { GroupFormDraft } from "../../helpers/group-form-draft";

function useGroupForm({
  group,
  draft,
  sourceParcoursId,
}: {
  group?: Group;
  draft: GroupFormDraft;
  sourceParcoursId?: number;
}) {
  const form = useForm<GroupFormValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      name: "",
      desc: "",
      formationId: 0,
      parcoursId: sourceParcoursId ?? 0,
    },
  });

  const isEditing = Boolean(group);
  useEffect(() => {
    if (!isEditing) {
      // Le brouillon est une saisie : il s'applique par-dessus le formulaire vierge.
      form.reset(
        {
          name: draft.values.name ?? "",
          desc: draft.values.desc ?? "",
          formationId: draft.values.formationId ?? 0,
          parcoursId: sourceParcoursId ?? draft.values.parcoursId ?? 0,
        },
        { keepDefaultValues: true },
      );
    }
  }, [draft.values, form, isEditing, sourceParcoursId]);

  useEffect(() => {
    if (group) {
      const saved = {
        name: group.name ?? "",
        desc: group.desc ?? "",
        formationId: group.formationId ?? 0,
        parcoursId: group.parcoursId ?? 0,
      };
      form.reset(saved);
      // Le brouillon s'applique par-dessus : ses écarts restent signalés comme modifiés.
      form.reset(
        {
          name: draft.values.name ?? saved.name,
          desc: draft.values.desc ?? saved.desc,
          formationId: draft.values.formationId ?? saved.formationId,
          parcoursId:
            sourceParcoursId ?? draft.values.parcoursId ?? saved.parcoursId,
        },
        { keepDefaultValues: true },
      );
    }
  }, [draft.values, form, group, sourceParcoursId]);

  return form;
}

export default useGroupForm;
