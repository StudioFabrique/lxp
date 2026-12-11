import { useRef, type PropsWithChildren, type ReactNode } from "react";
import { LoaderCircle, Minimize2, X } from "lucide-react";
import QuestionMarkTooltip from "../question-mark-tooltip/question-mark-tooltip";
import { cn } from "../../../utils/cn";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import { useModalAutoFocus } from "../../../hooks/useModalAutoFocus";
import { usePendingAction } from "../../../hooks/usePendingAction";
import DisabledReason from "../disabled-reason";
import { highlightQuoted } from "./highlight-quoted";

type ModalProps = {
  title?: string;
  headerActions?: ReactNode;
  titleTooltip?: string;
  onLeftClick?: () => void;
  /** Une action asynchrone (promesse renvoyée) met la modale en traitement : loader et boutons désactivés jusqu'à sa fin. */
  onRightClick?: () => void | Promise<unknown>;
  onMinimizeClick?: () => void;
  leftLabel?: string;
  rightLabel?: string;
  rightDisabled?: boolean;
  /** Raison affichée au survol tant que l'action de droite est désactivée. */
  rightDisabledReason?: string;
  isSubmitting?: boolean;
  buttonsBothTopBottom?: boolean;
  modalBoxStyle?: string;
  dialogAdditionalClass?: string;
  actionsClassName?: string;
  rightClassName?: string;
  closeButtonAtTop?: boolean;
};

const Modal = (props: PropsWithChildren<ModalProps>) => {
  // Traitement d'une action asynchrone, suivi ici pour que toutes les modales aient leur état de chargement.
  const { isPending, run } = usePendingAction();
  const isSubmitting = (props.isSubmitting ?? false) || isPending;
  const handleRightClick = () => {
    if (isSubmitting) return;
    // L'erreur reste visible en console, sans interrompre la page ; l'action gère son propre message à l'utilisateur.
    run(props.onRightClick).catch((error: unknown) => console.error(error));
  };
  const modalBoxRef = useRef<HTMLDivElement>(null);
  useModalAutoFocus(modalBoxRef);

  return (
    <dialog
      id="my_modal_4"
      className={cn("modal modal-open", props.dialogAdditionalClass)}
    >
      <div ref={modalBoxRef} className={cn("modal-box", props.modalBoxStyle)}>
        {props.buttonsBothTopBottom && !props.closeButtonAtTop && (
          <div className={cn("modal-action mb-4", props.actionsClassName ?? "")}>
            {props.leftLabel && (
              <button
                className="btn btn-outline btn-primary"
                disabled={isSubmitting}
                onClick={props.onLeftClick}
              >
                {props.leftLabel}
              </button>
            )}
            {props.onRightClick && (
              <DisabledReason reason={props.rightDisabled ? props.rightDisabledReason : undefined}>
<button
                className={cn("btn flex items-center gap-x-2", props.rightClassName ?? "btn-primary")}
                disabled={isSubmitting || props.rightDisabled}
                onClick={handleRightClick}
              >
                {isSubmitting ? <LoaderCircle className="size-5 animate-spin" /> : null}
                <span>{props.rightLabel}</span>
              </button>
</DisabledReason>
            )}
          </div>
        )}
        <div
          className={cn(
            "flex justify-between gap-5",
            props.title && "mb-4",
            props.headerActions && "flex-wrap items-center gap-3",
          )}
        >
          {props.title && (
            <h3 className={cn("font-bold text-lg", props.headerActions && "mr-auto")}>
              {highlightQuoted(formatTitle(props.title))}
            </h3>
          )}
          {props.titleTooltip && (
            <QuestionMarkTooltip
              tooltipPosition="left"
              tooltipValue={props.titleTooltip}
            />
          )}
          {props.headerActions}
          {props.closeButtonAtTop && props.onLeftClick && (
            <button
              type="button"
              className="btn btn-sm btn-ghost ml-auto gap-2"
              disabled={isSubmitting}
              onClick={props.onLeftClick}
            >
              <X className="size-4" />
              {props.leftLabel ?? "Fermer"}
            </button>
          )}
          {!(props.closeButtonAtTop && props.onLeftClick) &&
            props.onMinimizeClick && (
              <button
                type="button"
                className="btn btn-sm btn-ghost ml-auto"
                onClick={props.onMinimizeClick}
              >
                <Minimize2 />
              </button>
            )}
        </div>
        {props.children}
        {((props.onLeftClick && !props.closeButtonAtTop) ||
          props.onRightClick) && (
          <div className={cn("modal-action", props.actionsClassName ?? "")}>
            {props.onLeftClick && !props.closeButtonAtTop && (
              <button
                className="btn btn-outline btn-primary"
                disabled={isSubmitting}
                onClick={props.onLeftClick}
              >
                {props.leftLabel}
              </button>
            )}
            {props.onRightClick && (
              <DisabledReason reason={props.rightDisabled ? props.rightDisabledReason : undefined}>
<button
                className={cn("btn flex items-center gap-x-2", props.rightClassName ?? "btn-primary")}
                disabled={isSubmitting || props.rightDisabled}
                onClick={handleRightClick}
              >
                {isSubmitting ? <LoaderCircle className="size-5 animate-spin" /> : null}
                <span>{props.rightLabel}</span>
              </button>
</DisabledReason>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
};

export default Modal;
