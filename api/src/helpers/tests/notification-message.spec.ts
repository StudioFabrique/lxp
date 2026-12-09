import { notificationMessageHtml } from "../mail-template/notification-message.ts";
import type { MailContext } from "../mail-template/shared.ts";

const context = { organizationName: "Organisme" } as MailContext;

describe("E-mail d'une notification", () => {
  it("nomme l'expéditeur sous le message, même sans la variable {{expediteur}}", () => {
    const html = notificationMessageHtml("Bonjour", context, "left", "Marie Curie");
    expect(html).toContain("Message envoyé par <strong>Marie Curie</strong>");
  });

  it("échappe le nom de l'expéditeur", () => {
    const html = notificationMessageHtml("Bonjour", context, "left", "<b>Eve</b>");
    expect(html).not.toContain("<b>Eve</b>");
    expect(html).toContain("&lt;b&gt;Eve&lt;/b&gt;");
  });

  it("n'ajoute aucune signature sans expéditeur", () => {
    expect(notificationMessageHtml("Bonjour", context)).not.toContain("Message envoyé par");
  });
});
