import {
  ClipboardCheck,
  GraduationCap,
  MessageSquare,
  Rocket,
  UserPlus,
} from "lucide-react";
import { useContext } from "react";
import HeaderActions from "../../../components/headers/HeaderActions";
import { AuthContext } from "../../../store/AuthProvider";
import { isTeacherUser } from "../../../utils/helpers/user-role";

export default function QuickActions({
  onCreateFormation,
  onCreateParcours,
}: Readonly<{
  onCreateFormation: () => void;
  onCreateParcours: () => void;
}>) {
  const { user } = useContext(AuthContext);
  const isTeacher = isTeacherUser(user);

  return (
    <HeaderActions
      className="ml-auto"
      data-chatbot-target="quick-actions"
      actions={[
        {
          label: "Créer une formation",
          icon: GraduationCap,
          onSelect: onCreateFormation,
          permission: { action: "write", object: "formation" },
        },
        {
          label: "Créer un parcours",
          icon: Rocket,
          onSelect: onCreateParcours,
          permission: { action: "write", object: "parcours" },
        },
        {
          label: "Créer un utilisateur",
          icon: UserPlus,
          to: "/admin/user/add",
        },
        {
          label: "Voir les feedbacks",
          icon: MessageSquare,
          to: "/admin/feedbacks",
          hidden: !isTeacher,
        },
        {
          label: "Évaluer un apprenant",
          icon: ClipboardCheck,
          to: "/admin/teacher/evaluations",
          hidden: !isTeacher,
        },
      ]}
    />
  );
}
