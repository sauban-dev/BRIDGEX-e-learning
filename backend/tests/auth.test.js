import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { Settings, User } from "../src/models/index.js";
import { clearTestDB, setupTestDB, teardownTestDB } from "./setup.js";

const app = createApp({ serveFrontend: false });

beforeAll(async () => {
  await setupTestDB();
});

beforeEach(async () => {
  await clearTestDB();
  await Settings.getPlatformSettings();
});

afterAll(async () => {
  await teardownTestDB();
});

describe("Auth & Health API", () => {
  test("GET /api/health reports connected database", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.db).toBe("connected");
    expect(typeof res.body.uptime).toBe("number");
  });

  test("registers student and logs in via email or phone", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "Anya Sharma",
      email: "Anya@Example.com",
      phone: "9876543210",
      password: "Password123!",
      role: "student"
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user).toMatchObject({
      id: expect.any(String),
      name: "Anya Sharma",
      email: "anya@example.com",
      phone: "9876543210",
      role: "student"
    });

    const loginEmail = await request(app).post("/api/auth/login").send({
      identifier: "anya@example.com",
      password: "Password123!",
      role: "student"
    });
    expect(loginEmail.status).toBe(200);
    expect(loginEmail.body.token).toBeTruthy();

    const loginPhone = await request(app).post("/api/auth/login").send({
      identifier: "9876543210",
      password: "Password123!",
      role: "student"
    });
    expect(loginPhone.status).toBe(200);
    expect(loginPhone.body.user.email).toBe("anya@example.com");

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${loginPhone.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("anya@example.com");

    const refreshRes = await request(app)
      .post("/api/auth/refresh")
      .set("Authorization", `Bearer ${loginPhone.body.token}`);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.token).toBeTruthy();
    expect(refreshRes.body.user.email).toBe("anya@example.com");
  });

  test("rejects admin self-registration and unknown fields", async () => {
    const adminAttempt = await request(app).post("/api/auth/register").send({
      name: "Hacker",
      email: "hack@example.com",
      password: "Password123!",
      role: "admin"
    });
    expect(adminAttempt.status).toBe(400);

    const extraField = await request(app).post("/api/auth/register").send({
      name: "Valid Name",
      email: "valid@example.com",
      password: "Password123!",
      role: "student",
      unexpected: true
    });
    expect(extraField.status).toBe(400);
  });

  test("enforces role tab match, generic invalid credentials, and inactive user block", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Student One",
      email: "s1@example.com",
      password: "Password123!",
      role: "student"
    });

    const wrongTab = await request(app).post("/api/auth/login").send({
      identifier: "s1@example.com",
      password: "Password123!",
      role: "instructor"
    });
    expect(wrongTab.status).toBe(403);

    const badPass = await request(app).post("/api/auth/login").send({
      identifier: "s1@example.com",
      password: "WrongPassword",
      role: "student"
    });
    expect(badPass.status).toBe(401);
    expect(badPass.body.message).toBe("Invalid credentials");

    const missingUser = await request(app).post("/api/auth/login").send({
      identifier: "nobody@example.com",
      password: "WrongPassword",
      role: "student"
    });
    expect(missingUser.status).toBe(401);
    expect(missingUser.body.message).toBe("Invalid credentials");

    await User.updateOne({ email: "s1@example.com" }, { active: false });
    const inactiveLogin = await request(app).post("/api/auth/login").send({
      identifier: "s1@example.com",
      password: "Password123!",
      role: "student"
    });
    expect(inactiveLogin.status).toBe(403);
  });

  test("respects allowRegistrations, requireApproval, and maintenanceMode flags", async () => {
    const settings = await Settings.getPlatformSettings();
    settings.allowRegistrations = false;
    await settings.save();

    const closed = await request(app).post("/api/auth/register").send({
      name: "New User",
      email: "new@example.com",
      password: "Password123!",
      role: "student"
    });
    expect(closed.status).toBe(403);
    expect(closed.body.message).toBe("Registrations are currently closed.");

    settings.allowRegistrations = true;
    settings.requireApproval = true;
    await settings.save();

    const instReg = await request(app).post("/api/auth/register").send({
      name: "Inst Pending",
      email: "inst@example.com",
      password: "Password123!",
      role: "instructor"
    });
    expect(instReg.status).toBe(201);
    const instDoc = await User.findOne({ email: "inst@example.com" });
    expect(instDoc.canCreate).toBe(false);

    const adminHash = await bcrypt.hash("AdminPass123!", 10);
    await User.create({
      name: "Admin",
      email: "admin@bridgex.com",
      passwordHash: adminHash,
      role: "admin",
      active: true
    });

    settings.maintenanceMode = true;
    await settings.save();

    const blockedInstLogin = await request(app).post("/api/auth/login").send({
      identifier: "inst@example.com",
      password: "Password123!",
      role: "instructor"
    });
    expect(blockedInstLogin.status).toBe(503);

    const blockedPublic = await request(app).get("/api/courses");
    expect(blockedPublic.status).toBe(503);

    const adminLogin = await request(app).post("/api/auth/login").send({
      identifier: "admin@bridgex.com",
      password: "AdminPass123!",
      role: "admin"
    });
    expect(adminLogin.status).toBe(200);

    const healthDuringMaint = await request(app).get("/api/health");
    expect(healthDuringMaint.status).toBe(200);
  });

  test("role guards reject unauthenticated and cross-role requests", async () => {
    const noToken = await request(app).get("/api/admin/stats");
    expect(noToken.status).toBe(401);

    const reg = await request(app).post("/api/auth/register").send({
      name: "Student Two",
      email: "s2@example.com",
      password: "Password123!",
      role: "student"
    });
    const wrongRole = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${reg.body.token}`);
    expect(wrongRole.status).toBe(403);
  });
});
