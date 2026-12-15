import { ChevronLeft, ChevronRight } from "lucide-react";
import DropdownSelector from "../../components/UI/dropdown-selector/dropdown-selector";
import { SolarAltArrowDownBold } from "../../../src/components/UI/svg/alt-arrow-icon";
import iterateNumberToArray from "./iterate-number-to-array";
import useIsStuckToBottom from "./hooks/useIsStuckToBottom";
import { cn } from "../../utils/cn";

const scrollToListTop = () => {
  const scrollContainer = document.getElementById("main-scroll-container");

  if (scrollContainer) {
    scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
};

export type TablePaginationProps = {
  currentPage: number | null;
  maxPage: number | null;
  /** Sans `onSetItemsPerPage`, la taille de page est fixe et son sélecteur n'est pas affiché. */
  itemsPerPage?: number;
  leftText?: string;
  /** Faux quand le tableau est un panneau parmi d'autres : la page garde sa position au changement de page. */
  scrollToTopOnChange?: boolean;
  onSetCurrentPage: (currentPage: number) => void;
  onSetItemsPerPage?: (itemsPerPage: number) => void;
  onSetPreviousPage: () => void;
  onSetNextPage: () => void;
};

const TablePagination = (props: TablePaginationProps) => {
  const { ref, isStuck, hasScrolled } = useIsStuckToBottom();

  if (!props.currentPage || !props.maxPage) return null;

  const pageValueArray = iterateNumberToArray(props.maxPage, 5);

  const isFirstPage = props.currentPage === 1;
  const isLastPage = props.currentPage === props.maxPage;
  const isSinglePage = props.maxPage === 1;

  const { onSetItemsPerPage } = props;

  const changePage = (onChange: () => void) => {
    onChange();
    if (props.scrollToTopOnChange ?? true) scrollToListTop();
  };

  return (
    // Collée en bas de l'écran tant que la liste dépasse ; sous les en-têtes collés (z-30).
    // Pas sur mobile, où elle passerait sous le bouton de l'assistant.
    <div
      ref={ref}
      className={cn(
        "bg-primary text-primary-content pointer-events-auto mx-auto w-full rounded-lg px-4 py-2 shadow-lg",
        "md:sticky md:bottom-3 md:z-20",
        hasScrolled &&
          "transition-[width,border-radius] duration-300 ease-out motion-reduce:transition-none",
        isStuck && "md:w-[94%] md:rounded-2xl",
      )}
    >
      <div className="flex gap-4 flex-row items-center justify-between">
        {/* Section Gauche : Texte informatif */}
        <div className="text-center md:text-left">
          <p className="text-sm font-semibold opacity-90">{props.leftText}</p>
        </div>

        {/* Section Droite : Contrôles */}
        <div className="flex flex-row gap-4 sm:items-center justify-center ">
          {/* Navigation (Pagination) */}
          {!isSinglePage && (
            <div className="join flex items-center justify-center">
              <button
                onClick={() => changePage(props.onSetPreviousPage)}
                disabled={isFirstPage}
                className="join-item btn btn-sm btn-ghost text-primary-content hover:bg-transparent disabled:bg-transparent disabled:text-base-100/30"
                aria-label="Page précédente"
              >
                <ChevronLeft size={20} />
              </button>

              <DropdownSelector
                onSelect={(val) =>
                  changePage(() => props.onSetCurrentPage(Number(val)))
                }
                valueList={pageValueArray}
              >
                {props.currentPage} / {props.maxPage}
              </DropdownSelector>

              <button
                onClick={() => changePage(props.onSetNextPage)}
                disabled={isLastPage}
                className="join-item btn btn-sm btn-ghost text-primary-content hover:bg-transparent disabled:bg-transparent disabled:text-base-100/30"
                aria-label="Page suivante"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
          {/* Sélecteur d'éléments par page */}
          {onSetItemsPerPage && (
            <div className="flex items-center justify-center gap-2">
              <DropdownSelector
                onSelect={(val) =>
                  changePage(() => onSetItemsPerPage(Number(val)))
                }
                valueList={[10, 25, 50]}
              >
                <div className="flex items-center gap-1">
                  {props.itemsPerPage}
                  <SolarAltArrowDownBold />
                </div>
              </DropdownSelector>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TablePagination;
