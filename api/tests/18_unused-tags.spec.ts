import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.ts";
import { createPrismaClient } from "../src/utils/create-prisma-client.ts";
import mongoConnect from "../src/utils/services/db/mongo-connect.ts";

const prisma = createPrismaClient();

describe("tags inutilisés", () => {
  let authCookie: string;

  beforeAll(async () => {
    await mongoConnect();
    const loginResponse = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    authCookie = loginResponse.headers["set-cookie"][0];
  });

  afterAll(async () => {
    await prisma.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  test("refuse un appel sans session", async () => {
    await request(app).delete("/v1/tag/unused").expect(401);
  });

  test("ne supprime que les tags rattachés à aucun contenu", async () => {
    const unused = await prisma.orm.public.Tag.create({
      name: "tag-sans-usage",
      color: "#112233",
    });
    const used = await prisma.orm.public.Tag.create({
      name: "tag-avec-usage",
      color: "#445566",
    });
    await prisma.orm.public.TagsOnParcours.create({
      tagId: used.id,
      parcoursId: 1,
    });
    const lessonsBefore = await prisma.orm.public.Lesson.all();

    const list = await request(app)
      .get("/v1/tag/unused")
      .set("Cookie", authCookie)
      .expect(200);
    const listed = list.body.map((tag: { id: number }) => tag.id);
    expect(listed).toContain(unused.id);
    expect(listed).not.toContain(used.id);

    const { body } = await request(app)
      .delete("/v1/tag/unused")
      .set("Cookie", authCookie)
      .expect(200);
    expect(body.count).toBe(listed.length);

    expect(await prisma.orm.public.Tag.where({ id: unused.id }).all()).toEqual(
      [],
    );
    expect(
      await prisma.orm.public.Tag.where({ id: used.id }).all(),
    ).toHaveLength(1);
    expect(await prisma.orm.public.Lesson.all()).toHaveLength(
      lessonsBefore.length,
    );

    await prisma.orm.public.TagsOnParcours.where({
      tagId: used.id,
    }).deleteAndCount();
    await prisma.orm.public.Tag.where({ id: used.id }).deleteAndCount();
  });
});
