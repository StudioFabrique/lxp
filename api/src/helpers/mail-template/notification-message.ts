import {
  type MailContext,
  button,
  escapeHtml,
  instanceBrand,
  instanceHomeUrl,
  layout,
  organizationName,
} from "./shared.ts";

/** Message libre : le texte saisi reste du texte brut, seuls les retours à la ligne sont conservés. */
export function notificationMessageHtml(body: string, context: MailContext) {
  const paragraphs = body
    .split(/\r?\n\s*\r?\n/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px">${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`,
    )
    .join("");
  // Le bouton est ajouté après la saisie : la mise aux couleurs de l'instance ne touche que lui.
  return layout(
    `${paragraphs}${button(instanceHomeUrl(), "Accéder à la plateforme")}`,
    organizationName(context),
    instanceBrand(context),
  );
}
