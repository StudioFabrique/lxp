import { useMemo, useState } from "react";
import { HelpCircle, Plus, Tags as TagsIcon } from "lucide-react";
import EmptyStatePlaceholder from "../../../../../components/UI/empty-state-placeholder";
import Tag from "../../../../../../src/utils/interfaces/tag";
import QuestionMarkTooltip from "../../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import TagsList from "./tags-list";
import SearchTag from "./search-tag";
import { splitAvailableTags } from "./tags-selector.helpers";

interface Props {
  list?: Tag[];
  inheritedTags: Tag[];
  inheritedTagsLabel: string;
  onAddItems?: (items: number[]) => void;
  onCloseDrawer?: (id: string) => void;
}

const ParcoursTagsSelecter = (props: Props) => {
  const [searchTerm, setSearchTerm] = useState("");
  const allAvailableTags = useMemo(
    () => splitAvailableTags(props.list ?? [], props.inheritedTags),
    [props.list, props.inheritedTags],
  );
  const visibleTags = useMemo(
    () =>
      splitAvailableTags(props.list ?? [], props.inheritedTags, searchTerm),
    [props.list, props.inheritedTags, searchTerm],
  );

  const handleAddTag = (id: number) => {
    props.onAddItems?.([id]);
  };

  const handleAddAllInheritedTags = () => {
    props.onAddItems?.(allAvailableTags.inheritedTags.map((tag) => tag.id));
  };

  const openTagCreation = () => document.getElementById("create-tags")?.click();

  // Plus rien à ajouter : un seul état vide, centré, à la place des deux listes.
  if (
    allAvailableTags.inheritedTags.length === 0 &&
    allAvailableTags.globalTags.length === 0
  ) {
    return (
      <div className="flex h-full w-full flex-col justify-center sm:w-[35rem]">
        <div>
          <EmptyStatePlaceholder
            compact
            withBorder={false}
            icon={TagsIcon}
            title="Aucun tag à ajouter"
            description="Tous les tags disponibles sont déjà sélectionnés."
          >
            <button
              type="button"
              className="btn btn-primary"
              onClick={openTagCreation}
            >
              <Plus className="size-5" aria-hidden="true" />
              Créer de nouveaux tags
            </button>
          </EmptyStatePlaceholder>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full sm:w-[35rem] flex flex-col gap-y-4">
      <div className="flex gap-x-4 items-center">
        <SearchTag
          searchTerm={searchTerm}
          onSetSearchTerm={setSearchTerm}
        />
        <QuestionMarkTooltip
          tooltipValue="Les tags aident à trouver du contenu par mots-clés."
          tooltipPosition="left"
        >
          <HelpCircle className="w-6 h-6 text-primary" />
        </QuestionMarkTooltip>
      </div>

      <section className="flex flex-col gap-y-3">
        <div className="flex items-center justify-between gap-x-4">
          <h2 className="text-xl font-semibold">{props.inheritedTagsLabel}</h2>
          <button
            className="btn btn-sm btn-outline btn-primary"
            disabled={allAvailableTags.inheritedTags.length === 0}
            onClick={handleAddAllInheritedTags}
            type="button"
          >
            Tout ajouter
          </button>
        </div>
        {visibleTags.inheritedTags.length > 0 ? (
          <TagsList
            list={visibleTags.inheritedTags}
            onAddTag={handleAddTag}
          />
        ) : (
          <EmptyStatePlaceholder
            compact
            withBorder={false}
            icon={TagsIcon}
            title={
              allAvailableTags.inheritedTags.length === 0
                ? "Tous les tags hérités sont déjà sélectionnés"
                : "Aucun tag hérité ne correspond à la recherche"
            }
          />
        )}
      </section>

      <div className="divider my-1" />

      <section className="flex flex-col gap-y-3">
        <h2 className="text-xl font-semibold">Tags globaux</h2>
        {visibleTags.globalTags.length > 0 ? (
          <TagsList list={visibleTags.globalTags} onAddTag={handleAddTag} />
        ) : (
          <EmptyStatePlaceholder
            compact
            withBorder={false}
            icon={TagsIcon}
            title={
              allAvailableTags.globalTags.length === 0
                ? "Tous les tags globaux sont déjà sélectionnés"
                : "Aucun tag global ne correspond à la recherche"
            }
          />
        )}
      </section>

      <div className="flex justify-end">
        <button
          className="pl-2 text-xs text-primary btn btn-sm btn-ghost underline"
          onClick={openTagCreation}
          type="button"
        >
          <Plus className="w-4 h-4" />
          <span>Créer de nouveaux tags</span>
        </button>
      </div>
    </div>
  );
};
export default ParcoursTagsSelecter;
