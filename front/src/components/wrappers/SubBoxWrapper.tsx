import { ReactNode } from "react";
import { cn } from "../../utils/cn";

// Interface définissant les props du composant SubWrapper
interface Props {
  hasError?: boolean; // Indique si le wrapper doit afficher un style d'erreur
  children: ReactNode; // Contenu à afficher dans le wrapper
}

/**
 * Composant wrapper secondaire qui peut afficher un style d'erreur
 * @param props - Les props du composant
 * @returns Un div stylisé contenant les enfants
 */
const SubBoxWrapper = (props: Props) => {
  const children = props.children;
  // Style de base du wrapper
  const baseStyle =
    "flex flex-col gap-y-4 rounded-xl border border-base-300 p-4";
  // Style additionnel en cas d'erreur
  const errorStyle = "border-2 border-error";

  return (
    <div className={cn(baseStyle, props.hasError && errorStyle)}>
      {children}
    </div>
  );
};

export default SubBoxWrapper;
