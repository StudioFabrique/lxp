import { jest } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";

// Aucun mail réel : le transporteur SMTP est remplacé.
const sendMail = jest.fn(async (_message: Record<string, unknown>) => ({}));
jest.unstable_mockModule("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail }) },
}));

const { default: app } = await import("../src/app.ts");
const { prisma } = await import("../src/utils/db.ts");
const { default: mongoConnect } = await import("../src/utils/services/db/mongo-connect.ts");
const { default: Group } = await import("../src/utils/interfaces/db/group.ts");
const { default: User } = await import("../src/utils/interfaces/db/user.ts");
const { reconcileFollowUpInvitations, sendDueFollowUpInvitations } = await import(
  "../src/services/follow-up-invitations.ts"
);

describe("Envoi et réponse du formulaire de suivi", () => {
  let student: string[];
  let otherStudent: string[];
  let admin: string[];
  let studentId: number;
  let parcoursId: number;
  let formId: number;
  let mongoGroupId: string;
  let sqlGroupId: number;
  let initial: { isPublished: boolean; endDate: string | null };
  let questions: Array<{ id: number; type: string }>;

  const login = async (email: string) => {
    const response = await request(app)
      .post("/v1/auth/login")
      .send({ email, password: "Abcdef@123456" })
      .expect(200);
    return response.headers["set-cookie"] as unknown as string[];
  };

  const invitations = () =>
    prisma.orm.public.FollowUpInvitation.where({ formId, studentId })
      .select("status", "answers")
      .all();

  const answer = (answers: object[], cookie = student) =>
    request(app).post(`/v1/follow-up-form/mine/${formId}`).set("Cookie", cookie).send({ answers });

  beforeAll(async () => {
    await mongoConnect();
    admin = await login("admin@studio.eco");
    student = await login("apprenant@studio.eco");
    otherStudent = await login("rssi@studio.eco");

    const user = await User.findOne({ email: "apprenant@studio.eco" }).select("_id");
    const existing = await prisma.orm.public.Student.where({ idMdb: user!.id }).select("id").first();
    studentId = existing
      ? existing.id
      : (await prisma.orm.public.Student.create({ idMdb: user!.id })).id;

    const parcours = await prisma.orm.public.Parcours.select("id", "isPublished", "endDate")
      .orderBy((row) => row.id.desc())
      .first();
    parcoursId = parcours!.id;
    initial = { isPublished: parcours!.isPublished, endDate: parcours!.endDate };
    // Publié et terminé : l'envoi est dû par la date de fin.
    await prisma.orm.public.Parcours.where({ id: parcoursId }).update({
      isPublished: true,
      endDate: "2020-01-01T00:00:00.000Z",
    });

    const group = await Group.create({ name: "suivi de parcours", users: [user!._id], roles: [] });
    mongoGroupId = group.id;
    sqlGroupId = (await prisma.orm.public.Group.create({ idMdb: mongoGroupId })).id;
    await prisma.orm.public.GroupsOnParcours.create({ groupId: sqlGroupId, parcoursId });

    await prisma.orm.public.FollowUpForm.where({ parcoursId }).deleteAndCount();
    const created = await request(app)
      .post("/v1/follow-up-form")
      .set("Cookie", admin)
      .send({
        parcoursId,
        questions: [
          { label: "Libre ?", type: "free" },
          { label: "Choix ?", type: "choice", choices: ["Oui", "Non"] },
          { label: "Note ?", type: "scale" },
        ],
      })
      .expect(201);
    formId = created.body.id;
  });

  afterAll(async () => {
    await prisma.orm.public.FollowUpForm.where({ parcoursId }).deleteAndCount();
    await prisma.orm.public.GroupsOnParcours.where({ groupId: sqlGroupId }).deleteAndCount();
    await prisma.orm.public.Group.where({ id: sqlGroupId }).deleteAndCount();
    await prisma.orm.public.Parcours.where({ id: parcoursId }).update(initial);
    await Group.deleteOne({ _id: mongoGroupId });
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  const parcoursFollowUp = async (cookie = student) =>
    (
      await request(app)
        .get(`/v1/follow-up-form/mine/parcours/${parcoursId}`)
        .set("Cookie", cookie)
        .expect(200)
    ).body;

  it("n'ouvre rien tant que le parcours n'est pas terminé", async () => {
    const setEndDate = (endDate: string) =>
      prisma.orm.public.Parcours.where({ id: parcoursId }).update({ endDate });
    await setEndDate("2999-01-01T00:00:00.000Z");

    expect((await parcoursFollowUp()).formId).toBeNull();
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).set("Cookie", student).expect(404);

    await setEndDate("2020-01-01T00:00:00.000Z");
  });

  it("n'affiche rien tant que le délai d'envoi n'est pas écoulé", async () => {
    const setTiming = async (sendDelay: string, endDate: string) => {
      await prisma.orm.public.FollowUpForm.where({ id: formId }).update({ sendDelay });
      await prisma.orm.public.Parcours.where({ id: parcoursId }).update({ endDate });
    };
    await setTiming("1m", new Date(Date.now() - 3 * 24 * 60 * 60_000).toISOString());

    expect((await parcoursFollowUp()).formId).toBeNull();
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).set("Cookie", student).expect(404);
    const pending = await request(app).get("/v1/follow-up-form/mine").set("Cookie", student).expect(200);
    expect(pending.body).toEqual([]);

    await setTiming("immediate", "2020-01-01T00:00:00.000Z");
  });

  it("affiche le formulaire à échéance, sans dépendre du worker, au seul inscrit", async () => {
    const pending = await request(app).get("/v1/follow-up-form/mine").set("Cookie", student).expect(200);
    expect(pending.body).toEqual([
      expect.objectContaining({ formId, parcoursId, formationTitle: expect.any(String) }),
    ]);
    expect(await parcoursFollowUp()).toEqual({ formId, answeredAt: null });
    expect((await parcoursFollowUp(otherStudent)).formId).toBeNull();
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).set("Cookie", student).expect(200);
    expect(await invitations()).toHaveLength(0);
  });

  it("met l'apprenant en file une seule fois puis envoie un seul mail", async () => {
    await reconcileFollowUpInvitations();
    await reconcileFollowUpInvitations();
    expect(await invitations()).toHaveLength(1);

    await sendDueFollowUpInvitations(new Date(Date.now() + 1000));
    await sendDueFollowUpInvitations(new Date(Date.now() + 60 * 60_000));

    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(String(sendMail.mock.calls[0]![0].html)).toContain(`student/follow-up/${formId}`);
    expect((await invitations())[0]!.status).toBe("sent");
  });

  it("limite la réponse à son destinataire", async () => {
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).set("Cookie", otherStudent).expect(404);
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).set("Cookie", admin).expect(403);
    await request(app).get(`/v1/follow-up-form/mine/${formId}`).expect(401);

    const pending = await request(app).get("/v1/follow-up-form/mine").set("Cookie", student).expect(200);
    expect(pending.body).toEqual([expect.objectContaining({ formId })]);
    const form = await request(app)
      .get(`/v1/follow-up-form/mine/${formId}`)
      .set("Cookie", student)
      .expect(200);
    questions = form.body.questions;
  });

  it("refuse les réponses incomplètes ou hors des valeurs proposées", async () => {
    const [free, choice, scale] = questions;
    await answer([{ questionId: free!.id, value: "Bien" }]).expect(400);
    const complete = (choiceValue: string, note: string) => [
      { questionId: free!.id, value: "Bien" },
      { questionId: choice!.id, value: choiceValue },
      { questionId: scale!.id, value: note },
    ];
    await answer(complete("Peut-être", "5")).expect(400);
    await answer(complete("Oui", "0")).expect(400);
    await answer(complete("Oui", "11")).expect(400);

    await answer(complete("Oui", "10")).expect(201);
    await answer(complete("Oui", "10")).expect(409);

    expect((await invitations())[0]!.answers).toHaveLength(3);
    const pending = await request(app).get("/v1/follow-up-form/mine").set("Cookie", student).expect(200);
    expect(pending.body).toEqual([]);
  });

  it("présente les réponses aux seuls administrateurs", async () => {
    const path = `/v1/follow-up-form/${formId}/responses`;
    await request(app).get(path).expect(401);
    await request(app).get(path).set("Cookie", student).expect(403);

    const response = await request(app).get(path).set("Cookie", admin).expect(200);
    expect(response.body).toEqual(
      expect.objectContaining({ sentCount: 1, failedCount: 0 }),
    );
    expect(response.body.responses).toHaveLength(1);
    expect(response.body.responses[0].lastname).toBeTruthy();
    expect(response.body.responses[0].email).toBeUndefined();
    expect(response.body.responses[0].answers).toHaveLength(3);

    const list = await request(app).get("/v1/follow-up-form").set("Cookie", admin).expect(200);
    expect(list.body.find((form: { id: number }) => form.id === formId).responsesCount).toBe(1);
  });
});
