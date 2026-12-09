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
const { default: Role } = await import("../src/utils/interfaces/db/role.ts");
const { sendDueNotifications } = await import("../src/services/notification-deliveries.ts");

describe("HTTP /notification", () => {
  let admin: string[];
  let teacher: string[];
  let colleague: string[];
  let student: string[];
  let teacherId: string;
  let colleagueId: string;
  let studentId: string;
  let outsiderId: string;
  let strangerTeacherId: string;
  let groupId: string;
  let sqlGroupId: number;
  let parcoursId: number;

  const login = async (email: string) => {
    const response = await request(app)
      .post("/v1/auth/login")
      .send({ email, password: "Abcdef@123456" })
      .expect(200);
    return response.headers["set-cookie"] as unknown as string[];
  };
  const userId = async (email: string) =>
    (await User.findOne({ email }).select("_id"))!.id as string;
  const get = (path: string, cookie: string[]) =>
    request(app).get(`/v1/notification${path}`).set("Cookie", cookie);
  const send = (body: object, cookie = teacher) =>
    request(app).post("/v1/notification/messages").set("Cookie", cookie).send(body);
  const toStudents = (recipientIds: string[], subject: string) => ({
    audience: "students",
    recipientIds,
    subject,
    body: "Bonjour {{prenom}}, de la part de {{expediteur}}.",
  });
  const visibleSubjects = async (cookie: string[]) =>
    (await get("/messages?limit=100", cookie).expect(200)).body.messages.map(
      (message: { subject: string }) => message.subject,
    );

  const cleanUp = async () => {
    await prisma.orm.public.NotificationMessage.where((row) => row.id.gt(0)).deleteAndCount();
    await prisma.orm.public.NotificationTemplate.where((row) => row.id.gt(0)).deleteAndCount();
  };

  beforeAll(async () => {
    await mongoConnect();
    await User.updateMany(
      { email: { $in: ["formateur2@studio.eco", "rssi@studio.eco"] } },
      { isActive: true },
    );
    admin = await login("admin@studio.eco");
    teacher = await login("formateur@studio.eco");
    colleague = await login("formateur2@studio.eco");
    student = await login("apprenant@studio.eco");
    teacherId = await userId("formateur@studio.eco");
    colleagueId = await userId("formateur2@studio.eco");
    studentId = await userId("apprenant@studio.eco");
    outsiderId = await userId("rssi@studio.eco");

    const teacherRoles = await Role.find({ rank: 2 }).select("_id");
    const sharedContacts = await prisma.orm.public.Contact.where((contact) =>
      contact.parcours.some((link) => link.parcoursId.gt(0)),
    )
      .select("idMdb")
      .all();
    strangerTeacherId = (await User.findOne({
      roles: { $in: teacherRoles.map((role) => role._id) },
      _id: { $nin: sharedContacts.map((contact) => contact.idMdb) },
    }).select("_id"))!.id;
    await User.updateMany(
      { _id: { $in: [studentId, strangerTeacherId] } },
      { isActive: true },
    );

    const parcours = (await prisma.orm.public.Parcours.select("id")
      .orderBy((row) => row.id.asc())
      .first())!;
    parcoursId = parcours.id;
    for (const idMdb of [teacherId, colleagueId]) {
      const contact =
        (await prisma.orm.public.Contact.where({ idMdb }).select("id").first()) ??
        (await prisma.orm.public.Contact.create({ idMdb, role: "teacher" }));
      await prisma.orm.public.ContactsOnParcours.where({ parcoursId, contactId: contact.id })
        .upsert({
          create: { parcoursId, contactId: contact.id },
          update: {},
          conflictOn: { parcoursId, contactId: contact.id },
        });
    }

    const group = await Group.create({ name: "notifications", users: [studentId], roles: [] });
    groupId = group.id;
    sqlGroupId = (await prisma.orm.public.Group.create({ idMdb: groupId })).id;
    await prisma.orm.public.GroupsOnParcours.create({ groupId: sqlGroupId, parcoursId });
    await cleanUp();
  });

  afterAll(async () => {
    await cleanUp();
    await prisma.orm.public.GroupsOnParcours.where({ groupId: sqlGroupId }).deleteAndCount();
    await prisma.orm.public.Group.where({ id: sqlGroupId }).deleteAndCount();
    await Group.deleteOne({ _id: groupId });
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  it("refuse les visiteurs et les apprenants", async () => {
    await request(app).get("/v1/notification/messages").expect(401);
    await get("/messages", student).expect(403);
    await get("/recipients?audience=students", student).expect(403);
    await send(toStudents([studentId], "Interdit"), student).expect(403);
  });

  it("limite les destinataires et groupes d'un formateur à son périmètre", async () => {
    const students = (await get("/recipients?audience=students", teacher).expect(200)).body;
    expect(students.map((item: { id: string }) => item.id)).toContain(studentId);
    expect(students.map((item: { id: string }) => item.id)).not.toContain(outsiderId);

    const teachers = (await get("/recipients?audience=teachers", teacher).expect(200)).body;
    const teacherIds = teachers.map((item: { id: string }) => item.id);
    expect(teacherIds).toContain(colleagueId);
    expect(teacherIds).not.toContain(teacherId);
    expect(teacherIds).not.toContain(strangerTeacherId);

    const groups = (await get("/groups", teacher).expect(200)).body;
    expect(groups).toContainEqual(expect.objectContaining({ id: groupId, studentCount: 1 }));

    await send(toStudents([studentId, outsiderId], "Hors périmètre")).expect(404);
    await send({ audience: "teachers", recipientIds: [strangerTeacherId], subject: "a", body: "b" })
      .expect(404);
    // Un formateur n'est pas un apprenant.
    await send(toStudents([colleagueId], "Mauvais rang"), admin).expect(404);
  });

  it.each([
    ["sans destinataire", { audience: "students", recipientIds: [], subject: "a", body: "b" }],
    ["objet vide", { audience: "students", recipientIds: ["a".repeat(24)], subject: "  ", body: "b" }],
    ["identifiant invalide", { audience: "students", recipientIds: ["1"], subject: "a", body: "b" }],
    ["groupe absent", { audience: "group", subject: "a", body: "b" }],
    ["public inconnu", { audience: "all", subject: "a", body: "b" }],
  ])("rejette une saisie invalide : %s", async (_case, body) => {
    await send(body).expect(400);
  });

  it("refuse une variable inconnue ou sans valeur dans le contexte", async () => {
    await send({ ...toStudents([studentId], "{{inconnue}}") }).expect(400);
    await send(toStudents([studentId], "{{groupe}}")).expect(400);
  });

  it("envoie à un groupe avec ses variables et ne renvoie pas deux fois", async () => {
    await send({
      audience: "group",
      groupId,
      subject: "Groupe {{groupe}}",
      body: "{{prenom}} <b>{{parcours}}</b>",
    }).expect(201);

    sendMail.mockClear();
    await sendDueNotifications(new Date(Date.now() + 1000));
    await sendDueNotifications(new Date(Date.now() + 1000));

    expect(sendMail).toHaveBeenCalledTimes(1);
    const mail = sendMail.mock.calls[0][0] as { subject: string; html: string };
    expect(mail.subject).toBe("Groupe notifications");
    expect(mail.html).toContain("Jacqueline &lt;b&gt;");
    expect(mail.html).not.toContain("{{");
  });

  it("montre l'historique selon le périmètre", async () => {
    await send(toStudents([studentId], "Admin vers apprenant"), admin).expect(201);
    await send(toStudents([outsiderId], "Admin hors périmètre"), admin).expect(201);
    await send(
      { audience: "teachers", recipientIds: [strangerTeacherId], subject: "Entre direction et formateur", body: "x" },
      admin,
    ).expect(201);
    await send({ audience: "teachers", recipientIds: [colleagueId], subject: "Entre collègues", body: "x" })
      .expect(201);

    const forTeacher = await visibleSubjects(teacher);
    expect(forTeacher).toEqual(
      expect.arrayContaining(["Admin vers apprenant", "Entre collègues", "Groupe {{groupe}}"]),
    );
    expect(forTeacher).not.toContain("Admin hors périmètre");
    expect(forTeacher).not.toContain("Entre direction et formateur");
    expect(await visibleSubjects(colleague)).toContain("Entre collègues");
    expect(await visibleSubjects(admin)).toHaveLength(5);

    const hidden = (await get("/messages?search=hors%20p%C3%A9rim", admin).expect(200)).body;
    expect(hidden.total).toBe(1);
    await get(`/messages/${hidden.messages[0].id}`, teacher).expect(404);
  });

  it("masque à un formateur les destinataires hors de son périmètre", async () => {
    const created = await send(toStudents([studentId, outsiderId], "Mixte"), admin).expect(201);

    const detail = (await get(`/messages/${created.body.id}`, teacher).expect(200)).body;
    expect(detail.recipients.map((item: { id: string }) => item.id)).toEqual([studentId]);
    expect(detail.hiddenRecipientCount).toBe(1);
  });

  it("partage les modèles des administrateurs et garde les autres privés", async () => {
    const post = (cookie: string[], name: string) =>
      request(app)
        .post("/v1/notification/templates")
        .set("Cookie", cookie)
        .send({ name, subject: "{{groupe}}", body: "{{prenom}}" })
        .expect(201);
    const shared = (await post(admin, "Partagé")).body.id;
    const own = (await post(teacher, "Personnel")).body.id;

    const names = async (cookie: string[]) =>
      (await get("/templates", cookie).expect(200)).body.map((item: { name: string }) => item.name);
    expect(await names(teacher)).toEqual(["Partagé", "Personnel"]);
    expect(await names(colleague)).toEqual(["Partagé"]);
    expect(await names(admin)).toEqual(["Partagé"]);

    const remove = (id: number, cookie: string[]) =>
      request(app).delete(`/v1/notification/templates/${id}`).set("Cookie", cookie);
    await remove(shared, teacher).expect(403);
    await remove(own, colleague).expect(404);
    await remove(own, teacher).expect(200);
    await request(app)
      .put(`/v1/notification/templates/${shared}`)
      .set("Cookie", admin)
      .send({ name: "Partagé", subject: "{{inconnue}}", body: "x" })
      .expect(400);
  });
});
