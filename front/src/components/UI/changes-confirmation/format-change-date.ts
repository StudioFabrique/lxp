export const localeDate = (date: Date) =>
  Number.isNaN(date.getTime()) ? "Vide" : date.toLocaleDateString("fr-FR");
