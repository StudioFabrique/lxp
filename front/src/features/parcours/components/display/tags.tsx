import { Tags as TagsIcon } from "lucide-react";
import TagItem from "../../../../components/UI/tag-item/tag-item";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";
import type Tag from "../../../../utils/interfaces/tag";
import CollapsibleSection from "./collapsible-section";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import { formatNumber } from "../../../../utils/helpers/format-number";

/** Tags montrés carte repliée, avant le compte des suivants. */
const PREVIEW_TAGS_COUNT = 15;

type TagsProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const Tags = ({ open, onOpenChange }: TagsProps) => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const tags = (parcours?.tags ?? []).map((item) =>
    "tag" in item ? (item.tag as Tag) : item,
  );

  if (tags.length === 0) return null;

  const previewTags = tags.slice(0, PREVIEW_TAGS_COUNT);
  const remainingTags = tags.length - previewTags.length;

  return (
    <BoxWrapper className="h-auto gap-0 overflow-hidden p-0">
      <CollapsibleSection
        title="Tags"
        icon={<TagsIcon className="size-5 shrink-0" aria-hidden="true" />}
        className="bg-transparent"
        open={open}
        onOpenChange={onOpenChange}
        preview={
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            {previewTags.map((tag) => (
              <TagItem key={tag.id} tag={tag} noIcon />
            ))}
            {remainingTags > 0 ? (
              <span className="shrink-0 text-sm text-base-content/60">
                +{formatNumber(remainingTags)}
              </span>
            ) : null}
          </span>
        }
      >
        <div className="flex flex-wrap gap-2 overflow-y-auto">
          {tags.map((tag) => (
            <TagItem key={tag.id} tag={tag} noIcon />
          ))}
        </div>
      </CollapsibleSection>
    </BoxWrapper>
  );
};

export default Tags;
