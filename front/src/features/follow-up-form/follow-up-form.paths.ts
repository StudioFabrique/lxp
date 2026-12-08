/** Les formulaires de suivi se consultent depuis « Gestion des notifications ». */
export const followUpFormListPath = "/admin/notifications?filtre=suivi";
export const newFollowUpFormPath = "/admin/follow-up-forms/new";

/** Aperçu, dernière étape de l'édition d'un parcours : c'est là qu'on le publie. */
export const parcoursPublicationPath = (parcoursId: number) =>
  `/admin/parcours/edit/${parcoursId}?step=7`;
