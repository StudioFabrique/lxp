import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AvatarCard from "./avatar-card";

const render = (avatarSrc?: string) =>
  renderToStaticMarkup(
    <AvatarCard
      _id="1"
      avatarSrc={avatarSrc}
      username="léa exemple"
      message="Bonjour"
      feelingLevel={4}
      feedbackAt="2026-12-07T10:00:00Z"
      hasBeenReviewed={false}
      studentId="2"
      onReview={() => undefined}
    />,
  );

describe("AvatarCard", () => {
  it("affiche les initiales d'un apprenant sans photo", () => {
    const markup = render();

    expect(markup).toContain(">LE</p>");
    expect(markup).not.toContain("<img");
  });

  it("affiche la photo quand elle existe", () => {
    expect(render("data:image/png;base64,AAAA")).toContain(
      "Avatar de Léa Exemple",
    );
  });
});
