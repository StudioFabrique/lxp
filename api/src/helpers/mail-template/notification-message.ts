import type { NotificationAlignment } from "../../config/notification.ts";
import {
  type MailContext,
  escapeHtml,
  instanceBrand,
  layout,
  organizationName,
} from "./shared.ts";

/** Message libre : le texte saisi reste du texte brut, seuls les retours à la ligne sont conservés. */
export function notificationMessageHtml(
  body: string,
  context: MailContext,
  align: NotificationAlignment = "left",
) {
  const paragraphs = body
    .split(/\r?\n\s*\r?\n/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;text-align:${align}">${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`,
    )
    .join("");
  // Rien n'est ajouté au texte saisi : l'e-mail contient exactement ce que l'aperçu a montré.
  return layout(paragraphs, organizationName(context), instanceBrand(context));
}
