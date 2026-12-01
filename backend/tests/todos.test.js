/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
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

async function createList(token, name) {
  const response = await request(app).post("/todo/lists").set(auth(token)).send({ name });
  return response.body;
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        title: "Buy milk",
        completed: false,
        userId: user.userId,
        listId: list.id,
      });
      expect(response.body.id).toEqual(expect.any(Number));
    });

    it("User adds a todo with an empty title", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Todo title is required." });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const listA = await createList(userA.token, "Work");
      const listB = await createList(userB.token, "Work");
      await request(app)
        .post(`/todo/lists/${listA.id}/todos`)
        .set(auth(userA.token))
        .send({ title: "My task" });
      await request(app)
        .post(`/todo/lists/${listB.id}/todos`)
        .set(auth(userB.token))
        .send({ title: "Their task" });

      const response = await request(app)
        .get(`/todo/lists/${listA.id}/todos`)
        .set(auth(userA.token));

      expect(response.status).toBe(200);
      expect(response.body.map((todo) => todo.title)).toEqual(["My task"]);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
      expect(response.body.title).toBe("Buy milk");
    });

    it("User marks a completed todo as incomplete", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });
      await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: true });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: false });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ title: "Buy oat milk" });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe("Buy oat milk");
      expect(response.body.userId).toBe(user.userId);
    });

    it("User deletes a todo", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(auth(user.token));

      expect(response.status).toBe(200);
      expect(await db.todo.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const secret = await createList(userB.token, "Secret");
      await request(app)
        .post(`/todo/lists/${secret.id}/todos`)
        .set(auth(userB.token))
        .send({ title: "Hidden task" });

      const response = await request(app)
        .get(`/todo/lists/${secret.id}/todos`)
        .set(auth(userA.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      expect(JSON.stringify(response.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const secret = await createList(userB.token, "Secret");

      const response = await request(app)
        .post(`/todo/lists/${secret.id}/todos`)
        .set(auth(userA.token))
        .send({ title: "Intruder task" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      expect(await db.todo.count({ where: { listId: secret.id } })).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const secret = await createList(userB.token, "Secret");
      const created = await request(app)
        .post(`/todo/lists/${secret.id}/todos`)
        .set(auth(userB.token))
        .send({ title: "Hidden task" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(userA.token))
        .send({ title: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${created.body.id} not found.` });
      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.title).toBe("Hidden task");
    });

    it("User attempts to delete another user's todo", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const secret = await createList(userB.token, "Secret");
      const created = await request(app)
        .post(`/todo/lists/${secret.id}/todos`)
        .set(auth(userB.token))
        .send({ title: "Hidden task" });

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(auth(userA.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${created.body.id} not found.` });
      expect(await db.todo.findByPk(created.body.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk", userId: 999, listId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(user.userId);
      expect(response.body.listId).toBe(list.id);
    });

    it("Unauthenticated API request for todos", async () => {
      const response = await request(app).get("/todo/lists/1/todos");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });
      await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy eggs" });

      const deleted = await request(app).delete(`/todo/lists/${list.id}`).set(auth(user.token));
      expect(deleted.status).toBe(200);
      expect(await db.todo.count({ where: { listId: list.id } })).toBe(0);

      const again = await request(app).get(`/todo/lists/${list.id}/todos`).set(auth(user.token));
      expect(again.status).toBe(404);
    });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk", dueDate: "2026-07-15" });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");

      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Task", dueDate: "not-a-date" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Due date must be a valid date in YYYY-MM-DD format." });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: "2026-07-20" });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBe("2026-07-20");
    });

    it("User clears a due date when editing a todo", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk", dueDate: "2026-07-20" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: null });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const user = await register();
      const list = await createList(user.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({ title: "Buy milk", dueDate: "2026-07-20" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: "2026-99-99" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Due date must be a valid date in YYYY-MM-DD format." });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.dueDate).toBe("2026-07-20");
    });

    it("User cannot set due date on another user's todo", async () => {
      const userA = await register();
      const userB = await register({ email: "bob@example.com", username: "bob" });
      const listB = await createList(userB.token, "Groceries");
      const created = await request(app)
        .post(`/todo/lists/${listB.id}/todos`)
        .set(auth(userB.token))
        .send({ title: "Buy milk", dueDate: "2026-07-01" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(userA.token))
        .send({ dueDate: "2026-07-15" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${created.body.id} not found.` });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.dueDate).toBe("2026-07-01");
      expect(stored.title).toBe("Buy milk");
    });
  });
});
