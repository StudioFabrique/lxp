import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.ts";
import { createPrismaClient } from "../src/utils/create-prisma-client.ts";
import mongoConnect from "../src/utils/services/db/mongo-connect.ts";
import Role from "../src/utils/interfaces/db/role.ts";
import User from "../src/utils/interfaces/db/user.ts";

const prisma = createPrismaClient();

describe("GET /v1/deletion-impact", () => {
  let authCookie: string;
  const get = (path: string) =>
    request(app).get(`/v1/deletion-impact/${path}`).set("Cookie", authCookie);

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

  test("compte les modules et les cours d'un parcours", async () => {
    const modules = await prisma.orm.public.Module.where({ parcoursId: 1 })
      .include("courses")
      .all();

    const { body } = await get("parcours/1").expect(200);

    expect(body.modules).toBe(modules.length);
    expect(body.courses).toBe(modules.flatMap((item) => item.courses).length);
    expect(body).toEqual(
      expect.objectContaining({
        lessons: expect.any(Number),
        activities: expect.any(Number),
        learners: expect.any(Number),
        groups: expect.any(Number),
      }),
    );
  });

  test("compte les leçons d'un cours", async () => {
    const lessons = await prisma.orm.public.Lesson.where({ courseId: 1 }).all();

    const { body } = await get("course/1").expect(200);

    expect(body.lessons).toBe(lessons.length);
  });

  test.each(["module/1", "formation/1"])("répond pour %s", async (path) => {
    await get(path).expect(200);
  });

  test("répond 404 pour un élément absent", async () => {
    await get("parcours/999999").expect(404);
  });

  test("compte ce qu'emporte la suppression d'un apprenant", async () => {
    const roles = await Role.find({ rank: 3 });
    const student = await User.findOne({ roles: { $in: roles } });

    const { body } = await get(`user/${student!._id}`).expect(200);

    expect(body).toEqual({
      groups: expect.any(Number),
      lessonsRead: expect.any(Number),
      quizAttempts: expect.any(Number),
      submissions: expect.any(Number),
      responses: expect.any(Number),
    });
  });

  test("refuse un visiteur sans session", async () => {
    const response = await request(app).get("/v1/deletion-impact/parcours/1");

    expect([401, 403]).toContain(response.status);
  });
});
