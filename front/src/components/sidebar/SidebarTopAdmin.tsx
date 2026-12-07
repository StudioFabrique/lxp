import { useContext } from "react";

import SidebarItem from "./SidebarItem";
import PermissionGuard from "../guards/PermissionGuard";
import { sidebarItems } from "../../config/sidebarItems";
import { AuthContext } from "../../store/AuthProvider";
import {
  getModulesLabel,
  hasRoleRank,
  isTeacherUser,
} from "../../utils/helpers/user-role";
import { sidebarListClassName } from "./sidebar-styles";

// Le contenu d'un module vit sous /parcours/module/:id mais relève de l'entrée « Modules ».
const MODULE_CONTENT_PATH = "parcours/module";
// Les formulaires de suivi se consultent depuis l'entrée « Gestion des notifications ».
const FOLLOW_UP_FORMS_PATH = "follow-up-forms";

type SharedSideBarProps = { currentRoute: string[] };

const SidebarTopAdmin = ({ currentRoute }: SharedSideBarProps) => {
  const { user } = useContext(AuthContext);
  const isTeacher = isTeacherUser(user);
  const isAdmin = hasRoleRank(user, [0, 1]);

  return (
    <ul className={sidebarListClassName}>
      {sidebarItems.admin.map((item) => {
        if (item.teacherOnly && !isTeacher) return null;
        if (item.adminOnly && !isAdmin) return null;

        const Icon = item.icon;
        const label =
          item.key === "module"
            ? getModulesLabel(user, item.label)
            : item.label;

        return (
          <PermissionGuard key={item.key} action="read" object={item.subject}>
            <SidebarItem
              currentRoute={currentRoute}
              itemPath={item.path}
              icon={<Icon className="w-4" />}
              linkTo={`/${currentRoute[0]}/${item.path}`}
              tooltipText={label}
              alsoActiveOn={
                item.key === "module"
                  ? [MODULE_CONTENT_PATH]
                  : item.key === "notifications"
                    ? [FOLLOW_UP_FORMS_PATH]
                    : undefined
              }
              notActiveOn={item.key === "parcours" ? [MODULE_CONTENT_PATH] : undefined}
            >
              {label}
            </SidebarItem>
          </PermissionGuard>
        );
      })}
    </ul>
  );
};

export default SidebarTopAdmin;
