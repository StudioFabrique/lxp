import { formatTitle } from "../../utils/helpers/text-helpers";
import { ReactNode, MouseEvent, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { editableTitleSchema } from "./editable-title.schema";
import { Eye, Trash2, PenLine, Check } from "lucide-react";
import ToolTipWarning from "./tooltip-warning/tooltip-warning";
import { cn } from "../../utils/cn";

type SelectableCardProps = {
  // Données
  title?: string;
  subtitle?: string | ReactNode;
  icon?: ReactNode;

  // État
  isSelected?: boolean;

  // Actions
  onAction?: () => void;
  actionLabel?: string;
  actionIcon?: ReactNode;

  onDelete?: () => void;
  deleteTooltip?: string;

  // Edition
  onEditTitle?: (newTitle: string) => void;

  // Style
  className?: string;

  error?: string;
};

const SelectableCard = ({
  title = "",
  subtitle,
  icon,
  isSelected = false,
  onAction,
  actionLabel = "Voir",
  actionIcon = <Eye className="w-4 h-4" />,
  onDelete,
  deleteTooltip = "Supprimer",
  onEditTitle,
  className = "",
  error,
}: SelectableCardProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const titleForm = useForm({
    resolver: zodResolver(editableTitleSchema),
    defaultValues: { title },
  });

  const handleDeleteClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (onDelete) onDelete();
  };

  const handleEditClick = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    titleForm.reset({ title });
    setIsEditing(true);
  };

  const handleSaveTitle = (e?: MouseEvent | React.KeyboardEvent) => {
    e?.stopPropagation();
    // Un titre vide abandonne la modification.
    void titleForm.handleSubmit(
      (values) => {
        onEditTitle?.(values.title);
        setIsEditing(false);
      },
      () => setIsEditing(false),
    )();
  };

  const handleInputClick = (e: MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn("card w-full overflow-hidden shadow-sm border transition-all duration-200 hover:shadow-md", isSelected ? "border-primary ring-1 ring-primary" : "border-base-200", error ? "bg-error/10" : "bg-base-300", className)}
    >
      <div className="card-body p-4">
        <div className="flex justify-between items-center w-full gap-4">
          {/* PARTIE GAUCHE : Contenu */}
          <div className="flex gap-4 items-center flex-1 min-w-0">
            {icon && <div className="flex-shrink-0">{icon}</div>}

            <div className="flex flex-col min-w-0 w-full group/card-title">
              {isEditing ? (
                <div className="flex items-center gap-2 w-full max-w-[200px]">
                  <input
                    type="text"
                    {...titleForm.register("title")}
                    aria-label="Titre"
                    onClick={handleInputClick}
                    className="input input-xs focus:border-0 focus:h-auto focus:rounded bg-base-100"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveTitle(e);
                      e.stopPropagation();
                    }}
                    autoFocus
                  />
                  <button
                    className="btn btn-xs btn-square btn-primary"
                    onClick={handleSaveTitle}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <h3
                  className="card-title text-base font-bold text-base-content flex gap-2 items-center"
                  title={formatTitle(title)}
                >
                  <span className="truncate first-letter:uppercase">
                    {formatTitle(title)}
                  </span>

                  {onEditTitle && (
                    <button
                      onClick={handleEditClick}
                      className="opacity-0 group-hover/card-title:opacity-100 transition-opacity p-1 hover:bg-base-content/10 rounded"
                    >
                      <PenLine className="w-3 h-3 text-base-content/60" />
                    </button>
                  )}

                  {error && (
                    <div className="flex-shrink-0">
                      <ToolTipWarning
                        absolutePos
                        tooltipPos="tooltip-left"
                        message={error}
                      />
                    </div>
                  )}
                </h3>
              )}

              {subtitle && (
                <div className="text-xs text-base-content/70 truncate">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          {/* PARTIE DROITE : Actions */}
          <div
            className={cn("flex gap-2 flex-none items-center", error && "mr-5")}
          >
            {onDelete && (
              <button
                onClick={handleDeleteClick}
                className="btn btn-sm btn-square btn-ghost text-error hover:bg-error/10 tooltip tooltip-left"
                data-tip={deleteTooltip}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            {onAction && (
              <button
                onClick={onAction}
                className={cn("btn btn-sm", isSelected
                    ? "btn-outline btn-primary"
                    : "btn-ghost btn-secondary")}
              >
                {actionIcon}
                <span className="hidden 2xl:inline whitespace-nowrap">
                  {actionLabel}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectableCard;
