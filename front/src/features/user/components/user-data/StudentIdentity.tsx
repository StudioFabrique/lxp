import { Mail, Phone, Rocket } from "lucide-react";
import { AvatarSmall } from "../../../../components/avatar/AvatarSmall";
import type User from "../../../../utils/interfaces/user";
import StudentInterests from "./StudentInterests";

type Props = {
  student: User;
  /** Titre du parcours rattaché à l'apprenant, `null` s'il n'en a pas. */
  parcoursTitle: string | null;
  /** Image du parcours, affichée en fond de la bannière. */
  imageUrl: string;
};

/** Identité de l'apprenant en tête de sa fiche : avatar, nom complet, statut et coordonnées. */
export default function StudentIdentity({ student, parcoursTitle, imageUrl }: Readonly<Props>) {
  const isActive = Boolean(student.isActive);
  const phone = student.phoneNumber?.trim();

  return (
    <header className="relative isolate overflow-hidden rounded-xl shadow-sm">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{ backgroundImage: `url("${imageUrl}")` }}
      />
      {/* Voile sombre uniforme : le texte reste lisible quelle que soit l'image du parcours. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-neutral/60 via-neutral/75 to-neutral/90" />
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center text-neutral-content">
        <AvatarSmall
          user={{ avatar: student.avatar, firstname: student.firstname, lastname: student.lastname }}
          imgClassName="size-24 shrink-0 rounded-full object-cover ring-4 ring-neutral-content/70"
          noImgClassName="flex size-24 shrink-0 items-center justify-center rounded-full bg-accent text-3xl font-bold text-secondary-content ring-4 ring-neutral-content/70"
        />
        <div className="flex min-w-0 flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="text-2xl font-bold capitalize leading-tight">
              {student.firstname} {student.lastname}
            </h2>
            {/* Seul un compte inactif mérite d'être signalé : l'état normal n'a pas besoin d'un badge. */}
            {isActive ? null : <span className="badge badge-warning">Inactif</span>}
          </div>
          <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-neutral-content/90">
            <li className="flex min-w-0 items-center gap-1.5">
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Adresse mail : </span>
              <span className="truncate">{student.email}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Téléphone : </span>
              {phone || "Non renseigné"}
            </li>
            <li className="flex items-center gap-1.5">
              <Rocket className="size-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">Parcours : </span>
              {parcoursTitle ?? "Aucun parcours"}
            </li>
          </ul>
        </div>
        <StudentInterests student={student} />
      </div>
    </header>
  );
}
