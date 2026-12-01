/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, validRegistration } from "./helpers.js";

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const registered = await request(app).post("/todo/register").send(validRegistration);
      const token = registered.body.token;

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const userA = await request(app).post("/todo/register").send(validRegistration);
      const userB = await request(app)
        .post("/todo/register")
        .send({
          ...validRegistration,
          email: "bob@example.com",
          username: "bob",
        });

      expect(userB.status).toBe(201);

      await db.list.create({ name: "Work", userId: userA.body.userId });
      await db.list.create({ name: "Bob only", userId: userB.body.userId });

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].name).toBe("Work");
      expect(response.body[0].userId).toBe(userA.body.userId);
      expect(response.body.every((list) => list.userId === userA.body.userId)).toBe(true);
    });

    it("Expired or invalid session token", async () => {
      const registered = await request(app).post("/todo/register").send(validRegistration);
      const token = registered.body.token;

      await db.session.update(
        { expirationDate: new Date(Date.now() - 60 * 1000) },
        { where: { token } }
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/);

      const invalid = await request(app)
        .get("/todo/lists")
        .set("Authorization", "Bearer not-a-real-token");

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
