/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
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

const updatedProfile = {
  fName: "Janet",
  lName: "Smith",
  email: "janet@example.com",
  username: "janet",
};

describe("Feature 4 — User Profile Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const user = await register();
      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send(updatedProfile);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.userId,
        ...updatedProfile,
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(user.userId);
      expect(await bcrypt.compare(validRegistration.password, stored.password)).toBe(true);

      const login = await request(app).post("/todo/login").send({
        username: "janet",
        password: validRegistration.password,
      });
      expect(login.status).toBe(200);
    });

    it("User fetches their own profile", async () => {
      const user = await register();
      const response = await request(app)
        .get(`/todo/users/${user.userId}`)
        .set(auth(user.token));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const userA = await register();
      const userB = await register({ email: "b@example.com", username: "userb" });

      const response = await request(app)
        .get(`/todo/users/${userB.userId}`)
        .set(auth(userA.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.userId} not found.` });
    });

    it("User attempts to update another user's profile", async () => {
      const userA = await register();
      const userB = await register({ email: "b@example.com", username: "userb" });

      const response = await request(app)
        .put(`/todo/users/${userB.userId}`)
        .set(auth(userA.token))
        .send({ ...updatedProfile, fName: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.userId} not found.` });

      const stored = await db.user.findByPk(userB.userId);
      expect(stored.fName).toBe("Jane");
      expect(stored.username).toBe("userb");
    });

    it("Unauthenticated profile API request", async () => {
      const response = await request(app).get("/todo/users/1");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });

    it("Profile update rejects a password that is too short", async () => {
      const user = await register();
      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send({ password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("Profile update rejects missing required fields", async () => {
      const user = await register();
      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send({
          lName: "Doe",
          email: "jdoe@example.com",
          username: "jdoe",
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(user.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const userA = await register();
      await register({ email: "b@example.com", username: "userb", fName: "Bob", lName: "Brown" });

      const response = await request(app)
        .put(`/todo/users/${userA.userId}`)
        .set(auth(userA.token))
        .send({
          fName: "Jane",
          lName: "Doe",
          email: "jdoe@example.com",
          username: "userb",
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });

      const userB = await db.user.findOne({ where: { username: "userb" } });
      expect(userB.fName).toBe("Bob");
    });

    it("Profile update rejects a duplicate email", async () => {
      const userA = await register();
      await register({ email: "b@example.com", username: "userb" });

      const response = await request(app)
        .put(`/todo/users/${userA.userId}`)
        .set(auth(userA.token))
        .send({
          fName: "Jane",
          lName: "Doe",
          email: "b@example.com",
          username: "jdoe",
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });

      const userB = await db.user.findOne({ where: { email: "b@example.com" } });
      expect(userB.username).toBe("userb");
    });

    it("Unauthenticated profile update API request", async () => {
      const response = await request(app).put("/todo/users/1").send({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
      });

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
