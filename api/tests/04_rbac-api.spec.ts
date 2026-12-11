import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.ts";
import Permission from "../src/utils/interfaces/db/permission.ts";
import Role from "../src/utils/interfaces/db/role.ts";
import User from "../src/utils/interfaces/db/user.ts";
import mongoConnect from "../src/utils/services/db/mongo-connect.ts";

describe("CASL API authorization", () => {
  beforeAll(async () => {
    await mongoConnect();
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

  it("returns 401 without a valid session", async () => {
    await request(app).get("/v1/formation").expect(401);
  });

  it("returns 403 for an authenticated ability without the route rule", async () => {
    const login = await request(app)
      .post("/v1/auth/login")
      .send({
        email: "apprenant@studio.eco",
        password: "Abcdef@123456",
      })
      .expect(200);

    await request(app)
      .get("/v1/permission/role")
      .set("Cookie", login.headers["set-cookie"])
      .expect(403);
  });

  it("keeps the root role out of role-management responses", async () => {
    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);

    const response = await request(app)
      .get("/v1/permission/role")
      .set("Cookie", login.headers["set-cookie"])
      .expect(200);

    expect(response.body.data).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ role: "root" })]),
    );
  });

  it("returns the number of users of each role", async () => {
    const studentRole = await Role.findOne({ role: "student" });
    if (!studentRole) throw new Error("RBAC fixtures are missing");
    const expected = await User.countDocuments({ roles: studentRole._id });

    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    const response = await request(app)
      .get("/v1/permission/role")
      .set("Cookie", login.headers["set-cookie"])
      .expect(200);

    expect(expected).toBeGreaterThan(0);
    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ role: "student", userCount: expected }),
      ]),
    );
  });

  it("hides equal and higher roles and rejects direct access", async () => {
    const [teacherRole, adminRole] = await Promise.all([
      Role.findOne({ role: "teacher" }),
      Role.findOne({ role: "admin" }),
    ]);
    if (!teacherRole || !adminRole) {
      throw new Error("RBAC fixtures are missing");
    }

    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    const cookie = login.headers["set-cookie"];

    const listResponse = await request(app)
      .get("/v1/permission/role")
      .set("Cookie", cookie)
      .expect(200);

    expect(listResponse.body.data).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ role: "admin" })]),
    );
    expect(listResponse.body.data).toEqual(
      expect.arrayContaining([expect.objectContaining({ role: "teacher" })]),
    );

    const searchResponse = await request(app)
      .get("/v1/permission/search/role/admin")
      .set("Cookie", cookie)
      .expect(200);
    expect(searchResponse.body.data).toEqual([]);

    await request(app)
      .get(`/v1/permission/resources/id/${adminRole._id}`)
      .set("Cookie", cookie)
      .expect(403);

    await request(app)
      .put(`/v1/permission/role/${adminRole._id}/reset`)
      .set("Cookie", cookie)
      .expect(403);
  });

  it("applies a role change immediately with the same JWT", async () => {
    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    const cookie = login.headers["set-cookie"];

    await request(app)
      .get("/v1/formation")
      .set("Cookie", cookie)
      .expect(200);

    const [adminRole, permission] = await Promise.all([
      Role.findOne({ role: "admin" }),
      Permission.findOne({ name: "read:formation" }),
    ]);
    if (!adminRole || !permission) throw new Error("RBAC fixtures are missing");

    try {
      await Role.updateOne(
        { _id: adminRole._id },
        { $pull: { permissions: permission._id } },
      );
      await request(app)
        .get("/v1/formation")
        .set("Cookie", cookie)
        .expect(403);
    } finally {
      await Role.updateOne(
        { _id: adminRole._id },
        { $addToSet: { permissions: permission._id } },
      );
    }
  });

  it("updates several role permissions at once", async () => {
    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    const cookie = login.headers["set-cookie"];
    const role = await Role.create({
      role: "bulk-permissions-test",
      label: "bulk permissions test",
      rank: 2,
      permissions: [],
    });
    const url = `/v1/permission/role/${role._id}/permissions`;
    const permissionNames = async () => {
      const updated = await Role.findById(role._id).populate<{
        permissions: Array<{ name: string }>;
      }>("permissions");
      return updated?.permissions.map(({ name }) => name).sort();
    };

    try {
      await request(app)
        .patch(url)
        .set("Cookie", cookie)
        .send({ grant: ["read:course", "update:course"], revoke: [] })
        .expect(200);
      await request(app)
        .patch(url)
        .set("Cookie", cookie)
        .send({ grant: ["read:quiz"], revoke: ["update:course"] })
        .expect(200);
      expect(await permissionNames()).toEqual(["read:course", "read:quiz"]);

      const details = await request(app)
        .get(`/v1/permission/resources/id/${role._id}`)
        .set("Cookie", cookie)
        .expect(200);
      expect(details.body.data.modelPermissions).toContain("update:course");
      expect(details.body.data.modelPermissions).not.toContain("update:role");

      await request(app)
        .patch(url)
        .set("Cookie", cookie)
        .send({ grant: ["read:unknown"], revoke: ["read:course"] })
        .expect(400);
      expect(await permissionNames()).toEqual(["read:course", "read:quiz"]);
    } finally {
      await Role.deleteOne({ _id: role._id });
    }
  });

  it("refuses bulk updates on an equal or higher role and without session", async () => {
    const adminRole = await Role.findOne({ role: "admin" });
    if (!adminRole) throw new Error("RBAC fixtures are missing");
    const url = `/v1/permission/role/${adminRole._id}/permissions`;
    const body = { grant: [], revoke: ["read:course"] };

    await request(app).patch(url).send(body).expect(401);

    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    await request(app)
      .patch(url)
      .set("Cookie", login.headers["set-cookie"])
      .send(body)
      .expect(403);
  });

  it("generates the technical name of a new role and keeps it on rename", async () => {
    const login = await request(app)
      .post("/v1/auth/login")
      .send({ email: "admin@studio.eco", password: "Abcdef@123456" })
      .expect(200);
    const cookie = login.headers["set-cookie"];
    const labels = ["tuteur un", "tuteur deux", "tuteur renommé"];

    try {
      for (const label of labels.slice(0, 2)) {
        await request(app)
          .post("/v1/permission/role")
          .set("Cookie", cookie)
          .send({ label, rank: 2 })
          .expect(201);
      }
      const [first, second] = await Promise.all(
        labels.slice(0, 2).map((label) => Role.findOne({ label })),
      );
      const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
      expect(first?.role).toMatch(uuid);
      expect(second?.role).toMatch(uuid);
      expect(second?.role).not.toBe(first?.role);

      await request(app)
        .put(`/v1/permission/role/${first?._id}`)
        .set("Cookie", cookie)
        .send({ label: labels[2], rank: 2 })
        .expect(200);
      expect((await Role.findById(first?._id))?.role).toBe(first?.role);
    } finally {
      await Role.deleteMany({ label: { $in: labels } });
    }
  });
});
