import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.ts";
import { prisma } from "../src/utils/db.ts";
import mongoConnect from "../src/utils/services/db/mongo-connect.ts";

/** Formulaire de suivi : réservé aux rangs 0 et 1, un seul par parcours. */
describe("HTTP /follow-up-form", () => {
  let admin: string[];
  let teacher: string[];
  let student: string[];
  let parcoursId: number;
  let formId: number;
  let wasPublished: boolean;

  const login = async (email: string) => {
    const response = await request(app)
      .post("/v1/auth/login")
      .send({ email, password: "Abcdef@123456" })
      .expect(200);
    return response.headers["set-cookie"] as unknown as string[];
  };

  const freeQuestion = { label: "Qu'avez-vous retenu ?", type: "free" };

  const post = (body: object, cookie = admin) =>
    request(app).post("/v1/follow-up-form").set("Cookie", cookie).send(body);

  const setPublished = (isPublished: boolean) =>
    prisma.orm.public.Parcours.where({ id: parcoursId }).update({ isPublished });

  const cleanUp = () =>
    prisma.orm.public.FollowUpForm.where({ parcoursId }).deleteAndCount();

  beforeAll(async () => {
    await mongoConnect();
    admin = await login("admin@studio.eco");
    teacher = await login("formateur@studio.eco");
    student = await login("apprenant@studio.eco");
    const parcours = await prisma.orm.public.Parcours.select("id", "isPublished")
      .orderBy((row) => row.id.asc())
      .first();
    parcoursId = parcours!.id;
    wasPublished = parcours!.isPublished;
    await setPublished(true);
    await cleanUp();
  });

  afterAll(async () => {
    await cleanUp();
    await setPublished(wasPublished);
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  it("refuse les visiteurs, apprenants et formateurs", async () => {
    await request(app).get("/v1/follow-up-form").expect(401);
    await request(app).get("/v1/follow-up-form").set("Cookie", student).expect(403);
    await request(app).get("/v1/follow-up-form").set("Cookie", teacher).expect(403);
    await post({ parcoursId, questions: [freeQuestion] }, teacher).expect(403);
  });

  it("indique qu'aucun formulaire n'existe encore pour le parcours", async () => {
    const response = await request(app)
      .get(`/v1/follow-up-form/parcours/${parcoursId}`)
      .set("Cookie", admin)
      .expect(200);

    expect(response.body.form).toBeNull();
    expect(response.body.parcours.formation.title).toBeTruthy();
  });

  it.each([
    ["sans question", []],
    ["libellé vide", [{ label: "   ", type: "free" }]],
    ["type inconnu", [{ label: "Question", type: "date" }]],
    ["QCM à un seul choix", [{ label: "Question", type: "choice", choices: ["Oui"] }]],
    ["choix en double", [{ label: "Question", type: "choice", choices: ["Oui", " oui "] }]],
  ])("rejette une saisie invalide : %s", async (_case, questions) => {
    await post({ parcoursId, questions }).expect(400);
  });

  it("refuse un parcours inexistant", async () => {
    await post({ parcoursId: 999999, questions: [freeQuestion] }).expect(404);
  });

  it("rejette un délai d'envoi inconnu", async () => {
    await post({ parcoursId, questions: [freeQuestion], sendDelay: "7m" }).expect(400);
  });

  it("refuse la création pour un parcours non publié", async () => {
    await setPublished(false);
    await post({ parcoursId, questions: [freeQuestion] }).expect(409);
    await setPublished(true);
  });

  it("verrouille les dates d'un parcours publié", async () => {
    const change = () =>
      request(app)
        .patch(`/v1/parcours/${parcoursId}`)
        .set("Cookie", admin)
        .send({ startDate: "2031-01-01", endDate: "2031-02-01" });

    await change().expect(409);
    await request(app)
      .put("/v1/parcours/update-dates")
      .set("Cookie", admin)
      .send({ parcoursId, startDate: "2031-01-01", endDate: "2031-02-01" })
      .expect(409);
  });

  it("crée un seul formulaire par parcours", async () => {
    const created = await post({
      parcoursId,
      questions: [{ label: " Satisfait ? ", type: "choice", choices: ["Oui", "Non"] }],
    }).expect(201);
    formId = created.body.id;

    await post({ parcoursId, questions: [freeQuestion] }).expect(409);

    const response = await request(app)
      .get(`/v1/follow-up-form/${formId}`)
      .set("Cookie", admin)
      .expect(200);
    expect(response.body.sendDelay).toBe("immediate");
    expect(response.body.questions).toEqual([
      expect.objectContaining({ label: "Satisfait ?", type: "choice", choices: ["Oui", "Non"] }),
    ]);
  });

  it("remplace les questions et vide les choix hors QCM", async () => {
    await request(app)
      .put(`/v1/follow-up-form/${formId}`)
      .set("Cookie", admin)
      .send({
        sendDelay: "2w",
        questions: [{ label: "Note globale", type: "scale", choices: ["ignoré"] }],
      })
      .expect(200);

    const response = await request(app)
      .get("/v1/follow-up-form")
      .set("Cookie", admin)
      .expect(200);
    const form = response.body.find((item: { id: number }) => item.id === formId);
    expect(form.sendDelay).toBe("2w");
    expect(form.questions).toEqual([
      expect.objectContaining({ label: "Note globale", type: "scale", choices: [] }),
    ]);
  });

  it("supprime le formulaire et ses questions", async () => {
    await request(app).delete(`/v1/follow-up-form/${formId}`).set("Cookie", admin).expect(200);
    await request(app).get(`/v1/follow-up-form/${formId}`).set("Cookie", admin).expect(404);

    const questions = await prisma.orm.public.FollowUpQuestion.where({ formId })
      .select("id")
      .all();
    expect(questions).toHaveLength(0);
  });
});
