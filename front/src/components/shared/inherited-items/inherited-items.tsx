/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { ReactNode, useEffect, useMemo, useState } from "react";
import { ListChecks, type LucideIcon } from "lucide-react";

import RightSideDrawer from "../../UI/right-side-drawer/right-side-drawer";
import ButtonAdd from "../../UI/button-add/button-add";
import SubBoxWrapper from "../../wrappers/SubBoxWrapper";
import EmptyStatePlaceholder from "../../UI/empty-state-placeholder";
import { cn } from "../../../utils/cn";
import { formatTitle } from "../../../utils/helpers/text-helpers";

interface InheritedItemsProps {
  visibleList?: boolean;
  capitalize?: boolean;
  tooltip?: string;
  buttonLabel?: string;
  children: ReactNode[];
  drawerId: string;
  drawerTitle: string;
  title?: string;
  loading: boolean;
  initialList: unknown[];
  selectedItems: unknown[];
  lockedItemIds?: number[];
  isDisabled?: boolean;
  property: string | string[]; // propriété(s) affichée(s) dans les listes
  onSubmit: (items: any[]) => void;
  titleSize?: "small" | "medium" | "large";
  /** Actions affichées dans l'en-tête, à gauche du bouton d'ouverture du drawer. */
  headerActions?: ReactNode;
  /** Texte de la liste vide ; « Aucun élément ajouté » par défaut. */
  emptyMessage?: string;
  /** Avec une icône, la liste vide devient un état vide centré dans l'espace restant. */
  emptyIcon?: LucideIcon;
}

const InheritedItems = (props: InheritedItemsProps) => {
  const visibleList = useMemo(() => {
    return props.visibleList ?? true;
  }, [props.visibleList]);

  const handleCloseDrawer = (id: string) => {
    document.getElementById(id)?.click();
  };
  const [currentItems, setCurrentItems] = useState<any[]>([]);
  const [notSelected, setNotSelected] = useState<any[]>([]);

  const isDisabled = useMemo(() => {
    return props.isDisabled ?? false;
  }, [props.isDisabled]);

  const sizeClass = useMemo(() => {
    switch (props.titleSize) {
      case "small":
        return "text-sm";
      case "medium":
        return "text-lg";
      case "large":
      default:
        return "text-xl";
    }
  }, [props.titleSize]);

  /**
   * ajoute des éléments à la liste des éléments sélectionnés
   * @param contactsIds string[]
   */
  const handleAddItem = (ids: number[]) => {
    if (isDisabled) return;
    let updatedItems = currentItems;
    (ids ?? []).forEach((item: any) => {
      const foundItem = props.initialList?.find(
        (element: any) => element.id === item,
      );
      if (foundItem) {
        updatedItems = [...updatedItems, foundItem];
      }
    });
    setCurrentItems(updatedItems);
    props.onSubmit(updatedItems);
  };

  /**
   * retire un contact de la liste des contacts du cours
   * @param value any (Constact)
   */
  const handleRemoveItem = (value: any) => {
    if (isDisabled) return;
    if (props.lockedItemIds?.includes(value.id)) return;
    const updatedItems = currentItems.filter((item) => item.id !== value.id);
    setCurrentItems(updatedItems);
    props.onSubmit(updatedItems);
  };

  /**
   * actualise la liste des contacts non sélectionnés en fonction
   * des contacts sélectionnés
   */
  useEffect(() => {
    let updatedItems: any[] = [];
    (props.initialList ?? []).forEach((item: any) => {
      const foundItem = currentItems.some((element) => element.id === item.id);
      if (!foundItem) {
        updatedItems = [...updatedItems, item];
      }
    });
    setNotSelected(updatedItems);
  }, [props.initialList, currentItems]);

  /**
   * met à jour la liste des objets sélectionnés qd les props sont modifiées
   */
  useEffect(() => {
    setCurrentItems(props.selectedItems ?? []);
  }, [props.selectedItems]);

  const emptyMessage = props.emptyMessage ?? "Aucun élément ajouté";
  const showPlaceholder = Boolean(props.emptyIcon) && visibleList && currentItems.length === 0;

  return (
    <section className={cn("w-full flex flex-col", showPlaceholder && "flex-1")}>
      <div className="flex flex-wrap items-center justify-between gap-y-2">
        {props.title ? (
          <h2
            className={cn(sizeClass, "p-2", props.titleSize === "large" && "font-bold")}
          >
            {formatTitle(props.title)}
          </h2>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
          {props.headerActions}
          <ButtonAdd
            label={props.buttonLabel ?? "Sélectionner"}
            icon={<ListChecks className="size-4" aria-hidden="true" />}
            small={true}
            loading={props.loading}
            isDisabled={isDisabled}
            onClickEvent={() => handleCloseDrawer(props.drawerId)}
          />
        </div>
      </div>
      <div
        className={cn(
          "w-full flex flex-col gap-y-4 mt-4",
          showPlaceholder && "flex-1 justify-center",
          // La majuscule à chaque mot vise les noms, pas la phrase de l'état vide.
          props.capitalize && !showPlaceholder && "capitalize",
        )}
      >
        {currentItems.length > 0 && (
          <>
            {React.cloneElement(
              props.children[0] as React.ReactElement,
              {
                list: currentItems,
                property: props.property,
                onRemoveItem: handleRemoveItem,
                lockedItemIds: props.lockedItemIds,
                isDisabled,
              } as any,
            )}
          </>
        )}
        {showPlaceholder ? (
          // L'enveloppe garde la hauteur du contenu : sans elle, le bloc s'étire et reste en haut.
          <div>
            <EmptyStatePlaceholder
              compact
              withBorder={false}
              icon={props.emptyIcon}
              title={emptyMessage}
            />
          </div>
        ) : currentItems.length === 0 && visibleList ? (
          <SubBoxWrapper>
            <p className="text-xs">{emptyMessage}</p>
          </SubBoxWrapper>
        ) : null}
      </div>
      <RightSideDrawer
        title={props.drawerTitle}
        id={props.drawerId}
        visible={false}
        onCloseDrawer={handleCloseDrawer}
      >
        {React.cloneElement(
          props.children[1] as React.ReactElement,
          {
            list: notSelected,
            onAddItems: handleAddItem,
            onCloseDrawer: handleCloseDrawer,
            tooltip: props.tooltip,
          } as any,
        )}
      </RightSideDrawer>
    </section>
  );
};

export default InheritedItems;
