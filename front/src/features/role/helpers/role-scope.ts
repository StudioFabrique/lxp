/** Périmètre appliqué par l'API selon le modèle du rôle, quels que soient ses droits. */
export function getRoleScopeDescription(rank: number): string {
  if (rank <= 1) return "Agit sur l'ensemble de la plateforme.";
  if (rank === 2) {
    return "Agit uniquement sur les parcours auxquels la personne est affectée.";
  }
  return "Accède uniquement aux parcours qui lui sont ouverts.";
}
