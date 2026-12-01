/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase, validRegistration } from "./helpers.js";

async function register(overrides = {}) {
  const response = await request(app).post("/todo/register").send({
    ...validRegistration,
    ...overrides,
  });
  return response.body;
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const user = await register();
      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "Groceries" });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        name: "Groceries",
        userId: user.userId,
      });
      expect(response.body.id).toEqual(expect.any(Number));
    });

    it("User creates a list with an empty name", async () => {
      const user = await register();
      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "List name is required." });
      expect(await db.list.count()).toBe(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const user = await register();
      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "a".repeat(101) });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "List name must be 100 characters or fewer." });
      expect(await db.list.count()).toBe(0);
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const user = await register();
      await request(app).post("/todo/lists").set(auth(user.token)).send({ name: "Work" });
      await request(app).post("/todo/lists").set(auth(user.token)).send({ name: "Personal" });

      const response = await request(app).get("/todo/lists").set(auth(user.token));

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const userA = await register();
      const userB = await register({
        email: "bob@example.com",
        username: "bob",
      });
      await request(app).post("/todo/lists").set(auth(userA.token)).send({ name: "Work" });
      await request(app)
        .post("/todo/lists")
        .set(auth(userB.token))
        .send({ name: "Secret Project" });

      const response = await request(app).get("/todo/lists").set(auth(userA.token));

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Work"]);
      expect(response.body.every((list) => list.userId === userA.userId)).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const user = await register();
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "Groceries" });

      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(user.token))
        .send({ name: "Shopping" });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: created.body.id,
        name: "Shopping",
        userId: user.userId,
      });
    });

    it("User deletes a list", async () => {
      const user = await register();
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "Groceries" });

      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(user.token));

      expect(response.status).toBe(200);
      expect(await db.list.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const userA = await register();
      const userB = await register({
        email: "bob@example.com",
        username: "bob",
      });
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(userB.token))
        .send({ name: "Secret Project" });

      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(userA.token))
        .send({ name: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${created.body.id} not found.` });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored.name).toBe("Secret Project");
    });

    it("User attempts to delete another user's list", async () => {
      const userA = await register();
      const userB = await register({
        email: "bob@example.com",
        username: "bob",
      });
      const created = await request(app)
        .post("/todo/lists")
        .set(auth(userB.token))
        .send({ name: "Secret Project" });

      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(userA.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${created.body.id} not found.` });
      expect(await db.list.findByPk(created.body.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const user = await register();
      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.token))
        .send({ name: "Groceries", userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(user.userId);
      expect(response.body.userId).not.toBe(999);
    });

    it("Unauthenticated API request to lists", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
