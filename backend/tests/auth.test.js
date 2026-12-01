/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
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

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const response = await request(app).post("/todo/register").send(validRegistration);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
      });
      expect(response.body.userId).toEqual(expect.any(Number));
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findOne({ where: { username: "jdoe" } });
      expect(stored.password).not.toBe(validRegistration.password);
      expect(await bcrypt.compare(validRegistration.password, stored.password)).toBe(true);
      expect(stored.role).toBe("worker");
    });

    it("User submits registration with missing email", async () => {
      const response = await request(app)
        .post("/todo/register")
        .send({ ...validRegistration, email: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is required." });
      expect(await db.user.count()).toBe(0);
    });

    it("User submits registration with password too short", async () => {
      const response = await request(app)
        .post("/todo/register")
        .send({ ...validRegistration, password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
      expect(await db.user.count()).toBe(0);
    });

    it("User registers with a duplicate username", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const response = await request(app)
        .post("/todo/register")
        .send({ ...validRegistration, email: "other@example.com" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });
      expect(await db.user.count()).toBe(1);
    });

    it("User registers with a duplicate email", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const response = await request(app)
        .post("/todo/register")
        .send({ ...validRegistration, username: "other" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });
      expect(await db.user.count()).toBe(1);
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      const passwordHash = await bcrypt.hash("password123", 10);
      await db.user.create({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        password: passwordHash,
      });

      const first = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "password123",
      });

      expect(first.status).toBe(200);
      expect(first.body).toMatchObject({
        username: "jdoe",
        role: "worker",
      });
      expect(first.body.userId).toEqual(expect.any(Number));
      expect(first.body.token).toEqual(expect.any(String));
      expect(first.body.password).toBeUndefined();

      const sessions = await db.session.findAll({ where: { userId: first.body.userId } });
      expect(sessions).toHaveLength(1);
      expect(new Date(sessions[0].expirationDate).getTime()).toBeGreaterThan(Date.now());

      const second = await request(app).post("/todo/login").send({
        username: " JDOE ",
        password: "password123",
      });

      expect(second.status).toBe(200);
      expect(second.body.token).toBe(first.body.token);
      expect(await db.session.count({ where: { userId: first.body.userId } })).toBe(1);
    });

    it("User signs in with invalid password", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "wrong-password",
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "  ",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const registered = await request(app).post("/todo/register").send(validRegistration);
      const token = registered.body.token;

      const logout = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(logout.status).toBe(200);
      expect(await db.session.findOne({ where: { token } })).toBeNull();

      const again = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(again.status).toBe(401);
    });
  });
});
