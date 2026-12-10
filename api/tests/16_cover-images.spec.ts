import mongoose from "mongoose";
import request from "supertest";
import sharp from "sharp";
import app from "../src/app.ts";
import { createPrismaClient } from "../src/utils/create-prisma-client.ts";
import mongoConnect from "../src/utils/services/db/mongo-connect.ts";

const prisma = createPrismaClient();

describe("images de couverture", () => {
  let authCookie: string;
  let image: Buffer;

  beforeAll(async () => {
    await mongoConnect();
    const loginResponse = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    authCookie = loginResponse.headers["set-cookie"][0];
    image = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#123456" },
    })
      .png()
      .toBuffer();
  });

  afterAll(async () => {
    await prisma.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  test("conserve les octets de l'image d'un parcours et produit sa vignette", async () => {
    await request(app)
      .put("/v1/parcours/update-image/1")
      .set("Cookie", authCookie)
      .field("parcoursId", "1")
      .attach("image", image, { filename: "cover.png", contentType: "image/png" })
      .expect(200);

    const parcours = await prisma.orm.public.Parcours.where({ id: 1 }).first();

    expect(Buffer.from(parcours!.image!).equals(image)).toBe(true);
    const thumb = await sharp(Buffer.from(parcours!.thumb!)).metadata();
    expect(thumb.width).toBe(400);
  });

  test("conserve les octets de l'image d'un cours", async () => {
    await request(app)
      .put("/v1/course/image")
      .set("Cookie", authCookie)
      .field("courseId", "1")
      .attach("image", image, { filename: "cover.png", contentType: "image/png" })
      .expect(201);

    const course = await prisma.orm.public.Course.where({ id: 1 }).first();

    expect(Buffer.from(course!.image!).equals(image)).toBe(true);
  });
});
