import { describe, expect, it } from "vitest";

import {
  createMessageSchema,
  emptyMessage,
  templateSchema,
  toMessagePayload,
} from "./notification.schema";

const groups = [
  { id: "g1", name: "A", studentCount: 2, parcoursTitle: "P", formationTitle: "F" },
  { id: "g2", name: "B", studentCount: 1, parcoursTitle: null, formationTitle: null },
];
const schema = createMessageSchema(groups);
const recipient = { id: "u1", name: "Camille Durand" };
const valid = { ...emptyMessage, recipients: [recipient], subject: " Objet ", body: "Bonjour {{prenom}}" };

const errorPaths = (values: object) =>
  schema.safeParse({ ...valid, ...values }).error?.issues.map((issue) => issue.path[0]) ?? [];

describe("schéma d'envoi", () => {
  it("construit un payload limité au public choisi", () => {
    expect(toMessagePayload(schema.parse(valid))).toEqual({
      audience: "students",
      recipientIds: ["u1"],
      subject: "Objet",
      body: "Bonjour {{prenom}}",
      align: "left",
    });
    expect(
      toMessagePayload(schema.parse({ ...valid, audience: "group", groupId: "g1", align: "right" })),
    ).toEqual({
      audience: "group",
      groupId: "g1",
      subject: "Objet",
      body: "Bonjour {{prenom}}",
      align: "right",
    });
  });

  it("refuse un alignement inconnu", () => {
    expect(errorPaths({ align: "justify" as never })).toEqual(["align"]);
  });

  it("exige un destinataire, un groupe, un objet et un message", () => {
    expect(errorPaths({ recipients: [] })).toEqual(["recipients"]);
    expect(errorPaths({ audience: "group" })).toEqual(["groupId"]);
    expect(errorPaths({ subject: "  ", body: "" })).toEqual(["subject", "body"]);
  });

  it("n'accepte les variables de groupe que lorsqu'elles auront une valeur", () => {
    expect(errorPaths({ body: "{{groupe}}" })).toEqual(["body"]);
    expect(errorPaths({ audience: "group", groupId: "g1", body: "{{parcours}}" })).toEqual([]);
    expect(errorPaths({ audience: "group", groupId: "g2", body: "{{groupe}}" })).toEqual([]);
    expect(errorPaths({ audience: "group", groupId: "g2", body: "{{parcours}}" })).toEqual(["body"]);
  });

  it("refuse une variable inconnue dans un modèle", () => {
    const template = { name: "Relance", subject: "{{groupe}}", body: "{{inconnue}}" };
    expect(templateSchema.safeParse(template).error?.issues.map((issue) => issue.path[0])).toEqual([
      "body",
    ]);
  });
});
