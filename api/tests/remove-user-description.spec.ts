import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { env } from "../src/config/env.ts";
import removeUserDescription from "../src/utils/services/db/remove-user-description.ts";
import User from "../src/utils/interfaces/db/user.ts";

const databaseName = `user-description-${randomUUID()}`;

beforeAll(async () => {
  if (env.ENVIRONMENT !== "test") throw new Error("Base de test requise");
  await mongoose.connect(env.MONGO_LOCAL_URL, { dbName: databaseName });
});
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("suppression de la présentation des utilisateurs", () => {
  test("efface le champ sans toucher au reste, et reste rejouable", async () => {
    await User.collection.insertOne({
      email: "ancien@test.fr",
      firstname: "ancien",
      lastname: "compte",
      description: "qui suis-je",
    });

    await removeUserDescription();
    await removeUserDescription();

    const user = await User.collection.findOne({ email: "ancien@test.fr" });
    expect(user).not.toHaveProperty("description");
    expect(user).toMatchObject({ firstname: "ancien", lastname: "compte" });
  });
});
