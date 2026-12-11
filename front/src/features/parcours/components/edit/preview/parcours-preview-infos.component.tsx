import { useParams } from "react-router";
import BoxWrapper from "../../../../../../src/components/wrappers/BoxWrapper";
import PreviewSection from "../../../../../components/preview/preview-section";
import PreviewField from "../../../../../components/preview/preview-field";
import ContactsList from "./contacts-list.component";
import Tag from "../../../../../../src/utils/interfaces/tag";
import TagsList from "./tags-list.component";
import { localeDate } from "../../../../../utils/helpers/locale-date";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import { useParcoursQuery } from "../../../hooks/useParcoursQuery";
import { formatTitle } from "../../../../../utils/helpers/text-helpers";
import type Group from "../../../../../utils/interfaces/group";
import { useRoleLabels } from "../../../../role/hooks/useRoleLabels";

interface ParcoursPreviewInfosProps {
  onEdit: (id: number) => void;
  groups: Group[];
  isTeacher: boolean;
}

/* Informations générales du parcours */
const ParcoursPreviewInfos = (props: ParcoursPreviewInfosProps) => {
  const { teamLabel } = useRoleLabels();
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const contacts = parcours?.contacts ?? [];
  const tags = (parcours?.tags ?? []).map((item) =>
    "tag" in item ? (item.tag as Tag) : item,
  );

  return (
    <BoxWrapper>
      <div className="flex flex-col gap-y-8">
        <span className="w-full flex justify-between items-center">
          <h2 className="text-xl font-bold">Informations</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-square text-primary"
            onClick={() => props.onEdit(1)}
            aria-label="Modifier les informations du parcours"
          >
            <span className="size-5">
              <EditIcon />
            </span>
          </button>
        </span>
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
          <PreviewSection>
            <dl className="flex flex-col gap-4">
              <PreviewField
                label="Formation"
                value={formatTitle(parcours?.formation.title)}
              />
              <PreviewField
                label="Titre du parcours"
                value={formatTitle(parcours?.title)}
              />
              <PreviewField
                label="Description du parcours"
                value={parcours?.description}
                className="max-h-[35vh] overflow-auto"
              />
              <PreviewField
                label="Niveau du parcours"
                value={parcours?.formation.level}
              />
              <PreviewField
                label="Classe virtuelle"
                value={parcours?.virtualClass}
              />
            </dl>
          </PreviewSection>
          <div className="flex min-w-0 flex-col gap-4">
            <PreviewSection title="Dates du parcours">
              <dl className="grid grid-cols-2 gap-4">
                <PreviewField
                  label="Début"
                  value={localeDate(parcours?.startDate ?? "")}
                />
                <PreviewField
                  label="Fin"
                  value={localeDate(parcours?.endDate ?? "")}
                />
              </dl>
            </PreviewSection>
            <PreviewSection title={teamLabel}>
              <ContactsList contactsList={contacts} />
            </PreviewSection>
            {props.isTeacher && (
              <PreviewSection title="Groupes">
                <ul className="flex flex-wrap gap-2">
                  {props.groups.map((group) => (
                    <li
                      className="badge badge-outline badge-primary text-xs"
                      key={group._id}
                    >
                      {group.name}
                    </li>
                  ))}
                </ul>
              </PreviewSection>
            )}
            <PreviewSection title="Tags">
              {tags.length > 0 ? (
                <TagsList tagsList={tags} />
              ) : (
                <p className="text-sm text-base-content/60">Aucun tag</p>
              )}
            </PreviewSection>
          </div>
        </div>
      </div>
    </BoxWrapper>
  );
};

export default ParcoursPreviewInfos;
