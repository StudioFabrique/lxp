import { formatTitle } from "../../../utils/helpers/text-helpers";
import { useContext, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";

import { cn } from "../../../utils/cn";
import { BoxWrapperNestingContext } from "../../wrappers/box-wrapper-nesting";
import CursorGlowCard from "../cursor-glow-card";
import Modal from "../modal/modal";
import TruncatedText from "../truncated-text";
import {
  HierarchicalListCardItem,
  HierarchicalListRow,
} from "./HierarchicalListRow";
import { formatNumber } from "../../../utils/helpers/format-number";

/** Même survol que les boutons posés sur une image : remplissage et léger agrandissement. */
const ACTION_HOVER_CLASSNAME = cn(
  // Même taille que les boutons posés sur une image.
  "[&_.btn-square.btn-sm]:size-7",
  "[&_.btn-ghost]:transition [&_.btn-ghost:not(:disabled):hover]:scale-110",
  "[&_.btn-ghost:not(:disabled):hover]:bg-primary [&_.btn-ghost:not(:disabled):hover]:text-primary-content",
  "[&_.btn-ghost.text-error:not(:disabled):hover]:bg-error [&_.btn-ghost.text-error:not(:disabled):hover]:text-error-content",
);

type HierarchicalListCardProps = {
  label?: string;
  title?: string;
  titleIcon?: ReactNode;
  titleRowClassName?: string;
  labelAccessory?: ReactNode;
  truncateTitle?: boolean;
  description?: ReactNode;
  action?: ReactNode;
  headerBackgroundImage?: string;
  headerClassName?: string;
  items?: HierarchicalListCardItem[];
  maxItemsShown?: number;
  showMore?: boolean;
  emptyMessage?: string;
  /** Remplace `emptyMessage` par un contenu riche (illustration, action) quand la liste est vide. */
  emptyState?: ReactNode;
  moreItemsLabel?: (remainingItemsCount: number) => string;
  overflowTitle?: string;
  footer?: ReactNode;
  footerClassName?: string;
  footerAtBottom?: boolean;
  hideLastItemDivider?: boolean;
  placeholder?: ReactNode;
  fullWidth?: boolean;
  /** Étire la carte jusqu'en bas de la page, quand elle en est le bloc principal. */
  fillPage?: boolean;
  /** Ajuste la hauteur au contenu, sans hauteur minimale : pour une liste courte et fixe. */
  fitContent?: boolean;
  disableHoverScale?: boolean;
  glowIntensity?: number;
  /** Contenu libre affiché à la place de la liste d'éléments. */
  children?: ReactNode;
  /** Rend toute la carte cliquable ; l'action et le pied restent utilisables. */
  to?: string;
  ariaLabel?: string;
};

const HierarchicalListCard = ({
  label,
  title,
  titleIcon,
  titleRowClassName,
  labelAccessory,
  truncateTitle,
  description,
  action,
  headerBackgroundImage,
  headerClassName,
  items = [],
  maxItemsShown = 2,
  showMore = true,
  emptyMessage = "Aucun élément associé",
  emptyState,
  moreItemsLabel = (remainingItemsCount) =>
    `Afficher plus (${formatNumber(remainingItemsCount)})`,
  overflowTitle = title ? `Autres éléments de ${formatTitle(title)}` : "Autres éléments",
  footer,
  footerClassName,
  footerAtBottom = false,
  hideLastItemDivider = false,
  placeholder,
  fullWidth = false,
  fillPage = false,
  fitContent = false,
  disableHoverScale = false,
  glowIntensity = 1,
  children,
  to,
  ariaLabel,
}: HierarchicalListCardProps) => {
  const [showRemainingItems, setShowRemainingItems] = useState(false);
  const visibleItems = items.slice(0, maxItemsShown);
  const remainingItems = items.slice(maxItemsShown);
  const hasHeader = Boolean(title);
  const isNested = useContext(BoxWrapperNestingContext);
  const titleClassName = "min-w-0 first-letter:uppercase text-xl font-bold";
  const labelRow =
    label || labelAccessory ? (
      <div className="flex items-center gap-2">
        {label ? (
          <p className={cn("select-none text-xs tracking-wide", headerBackgroundImage ? "text-white/80" : "text-base-content/80")}>
            {label}
          </p>
        ) : null}
        {labelAccessory ? (
          <div className="flex shrink-0 items-center">{labelAccessory}</div>
        ) : null}
      </div>
    ) : null;
  const actionSlot = action ? (
    <div className={cn("shrink-0", ACTION_HOVER_CLASSNAME, to && "relative z-10")}>{action}</div>
  ) : null;

  return (
    <>
      <CursorGlowCard
        glowColor="secondary"
        glowSize={2.4}
        glowIntensity={glowIntensity}
        allowOverflow
        disableHoverScale={disableHoverScale}
        className={cn(
          "rounded-box hover:z-10 focus-within:z-10",
          { "h-full": !fullWidth },
        )}
      >
        <ul
          data-fill-page={fillPage || undefined}
          className={cn(
            "list overflow-visible pb-2 rounded-box border border-base-300",
            // Pied vide (action refusée à l'utilisateur) : la dernière ligne n'a rien à séparer.
            "[&>li.list-row:has(+li:last-child:empty)]:after:hidden",
            {
              "h-full min-h-52": !fullWidth,
              "min-h-0": fitContent,
              // Sans pied, la hauteur minimale ne laisserait qu'un vide sous la liste.
              "has-[>li:last-child:empty]:min-h-0": !fullWidth && items.length > 0,
              "border-dashed border-primary/55 bg-base-200/40": !hasHeader,
              "bg-base-200": hasHeader && !isNested,
              "bg-base-100/60": hasHeader && isNested,
            },
          )}
        >
          {hasHeader ? (
            <>
              <li
                className={cn(
                  "rounded-t-[inherit] p-4 pb-3",
                  // Marges égales des deux côtés ; la flèche d'une carte cliquable tient dans le coin.
                  to && "px-5 pt-5",
                  {
                    "flex min-h-40 bg-cover bg-center text-white":
                      Boolean(headerBackgroundImage),
                  },
                  headerClassName,
                )}
                style={
                  headerBackgroundImage
                    ? {
                        // Assombrie surtout en haut, là où se trouve le texte.
                        backgroundImage: `linear-gradient(to bottom, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0.55) 65%, rgb(0 0 0 / 0.2)), url(${JSON.stringify(headerBackgroundImage)})`,
                      }
                    : undefined
                }
              >
                {/* Libellé et actions partagent la première ligne : titre et description prennent toute la largeur.
                    Même disposition avec ou sans image, pour un écart identique entre libellé et titre. */}
                <div className="flex w-full min-w-0 flex-col">
                  {labelRow || actionSlot ? (
                    // Hauteur d'un bouton, avec ou sans action : le titre tombe au même endroit sur toutes les cartes.
                    <div className="flex min-h-8 items-center justify-between gap-3">
                      {labelRow ?? <span />}
                      {actionSlot}
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    <div className={cn("flex min-w-0 items-center gap-2", titleRowClassName)}>
                      {titleIcon ? <span className="flex shrink-0 items-center" aria-hidden="true">{titleIcon}</span> : null}
                      {truncateTitle ? (
                        <TruncatedText
                          as="h4"
                          to={to}
                          // Sur une image, l'en-tête est assez haut pour un titre sur plusieurs lignes.
                          lines={headerBackgroundImage ? 3 : 1}
                          className={titleClassName}
                        >
                          {formatTitle(title)}
                        </TruncatedText>
                      ) : (
                        <h4 className={titleClassName}>{formatTitle(title)}</h4>
                      )}
                    </div>
                    {description ? (
                      <div className={cn("mt-1 text-xs", headerBackgroundImage ? "text-white/80" : "text-base-content/80")}>
                        {description}
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>

              {children ? <li className={cn("py-2", to ? "px-5" : "px-4")}>{children}</li> : null}

              {visibleItems.map((item, index) => (
                <HierarchicalListRow
                  key={item.id}
                  item={item}
                  hideDivider={
                    hideLastItemDivider && index === visibleItems.length - 1
                  }
                />
              ))}

              {items.length === 0 && !children ? (
                <li className="flex flex-1 items-center justify-center px-5 py-8 text-sm text-base-content/80 select-none">
                  {emptyState ?? emptyMessage}
                </li>
              ) : null}

              {showMore && remainingItems.length > 0 ? (
                <li className="flex justify-center px-5 py-3">
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost text-primary transition hover:scale-105 hover:bg-primary hover:text-primary-content"
                    onClick={() => setShowRemainingItems(true)}
                  >
                    {moreItemsLabel(remainingItems.length)}
                  </button>
                </li>
              ) : null}

              {footer ? (
                <li
                  className={cn(
                    "flex flex-col items-center gap-2 py-5 empty:hidden",
                    to && "relative z-10",
                    {
                      "mt-auto": items.length > 0 || footerAtBottom,
                      "flex-1 justify-center":
                        items.length === 0 && !footerAtBottom,
                    },
                    footerClassName,
                  )}
                >
                  {footer}
                </li>
              ) : null}
            </>
          ) : (
            <li className="flex flex-1 items-center justify-center p-6">
              {placeholder}
            </li>
          )}
        </ul>
        {to ? (
          <>
            <Link
              to={to}
              aria-label={ariaLabel ?? `Ouvrir ${formatTitle(title)}`}
              className="peer absolute inset-0 rounded-box focus-visible:outline-2 focus-visible:outline-primary"
            />
            {/* Signale au survol, ou au focus clavier, que toute la carte est cliquable. */}
            <ArrowUpRight
              className="pointer-events-none absolute right-1 top-1 size-4 translate-y-1 text-primary opacity-0 transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 peer-focus-visible:translate-y-0 peer-focus-visible:opacity-100 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </>
        ) : null}
      </CursorGlowCard>

      {showMore && showRemainingItems ? (
        <Modal
          title={overflowTitle}
          leftLabel="Fermer"
          onLeftClick={() => setShowRemainingItems(false)}
          modalBoxStyle="max-w-2xl"
          // Au-dessus du menu latéral (z-40) et de l'assistant (z-45), sous les menus d'actions des lignes (z-100).
          dialogAdditionalClass="z-50"
        >
          <ul className="list mt-5 overflow-visible rounded-box border border-base-300 bg-base-200">
            {remainingItems.map((item) => (
              <HierarchicalListRow
                key={item.id}
                item={item}
                dismissOverflow={() => setShowRemainingItems(false)}
              />
            ))}
          </ul>
        </Modal>
      ) : null}
    </>
  );
};

export default HierarchicalListCard;
