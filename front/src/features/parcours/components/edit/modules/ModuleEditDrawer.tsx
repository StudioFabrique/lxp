import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import RightSideDrawer from "../../../../../components/UI/right-side-drawer/right-side-drawer";
import ModuleForm from "./ModuleForm";

type Props = {
  isOpen: boolean;
} & Omit<ComponentProps<typeof ModuleForm>, "mode" | "footerClassName">;

/** Modification d'un module dans un panneau à droite, la liste des modules restant visible. */
const ModuleEditDrawer = ({ isOpen, ...formProps }: Props) => {
  const close = () => {
    if (!formProps.isSubmitting) formProps.onCancel();
  };

  // Hors du fondu d'apparition de la page, qui enfermerait le panneau sous la barre latérale.
  return createPortal(
    <RightSideDrawer
      id="edit_module_drawer"
      title="Modifier le module"
      visible={false}
      isOpen={isOpen}
      onCloseDrawer={close}
      panelClassName="sm:w-[42rem] sm:min-w-[42rem]"
    >
      {/* Le formulaire n'est monté qu'à l'ouverture : l'image temporaire repart de zéro. */}
      {isOpen && (
        <div
          className="flex min-h-full flex-col"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
        >
          <ModuleForm
            {...formProps}
            mode="edit"
            // Le pied rejoint les bords du panneau, dont la marge diffère de celle d'une modale.
            footerClassName="-mx-4 -mb-4 bg-base-200 px-4 pb-4 sm:-mx-4 sm:px-4 sm:pb-4"
          />
        </div>
      )}
    </RightSideDrawer>,
    document.body,
  );
};

export default ModuleEditDrawer;
