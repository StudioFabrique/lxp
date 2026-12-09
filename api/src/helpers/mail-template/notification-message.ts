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
  senderName?: string,
) {
  const paragraphs = body
    .split(/\r?\n\s*\r?\n/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;text-align:${align}">${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`,
    )
    .join("");
  // L'expéditeur est toujours nommé, que le texte saisi utilise ou non la variable {{expediteur}}.
  // L'aperçu et l'envoi passent par ce même gabarit : l'e-mail contient exactement ce que l'aperçu a montré.
  const signature = senderName?.trim()
    ? `<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid rgba(100,116,139,.35);font-size:14px;text-align:${align}">Message envoyé par <strong>${escapeHtml(senderName.trim())}</strong></p>`
    : "";
  return layout(paragraphs + signature, organizationName(context), instanceBrand(context));
}
