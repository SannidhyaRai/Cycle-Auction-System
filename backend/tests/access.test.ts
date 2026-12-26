import jwt from "jsonwebtoken";
import { beforeAll, describe, expect, it } from "vitest";
import { createAuction, createStudent, getAuctionRow, request, type Student } from "./helpers.js";

let student: Student, admin: Student;

beforeAll(async () => {
  [student, admin] = await Promise.all([createStudent("Student"), createStudent("Admin", { isAdmin: true })]);
});

const newStudent = (rollNumber: string) => ({
  name: "New Student",
  email: `new.${rollNumber}@snu.edu.in`,
  contact: "+91 98765 43210",
  password: "correct horse",
  rollNumber,
  branch: "Computer Science",
  year: "2nd Year",
});

describe("accounts", () => {
  it("registers, logs in and loads the profile", async () => {
    const details = newStudent("7001");
    expect((await request("POST", "/api/register", { body: details })).status).toBe(200);

    const login = await request("POST", "/api/login", { body: { email: details.email, password: details.password } });
    expect(login.body.user).toMatchObject({ name: "New Student", isAdmin: false });

    const profile = await request("GET", "/api/profile", { token: login.body.token });
    expect(profile.body.user.email).toBe(details.email);
    expect(JSON.stringify([login.body, profile.body])).not.toMatch(/password|\$2[aby]\$/);
  });

  it("only accepts university emails", async () => {
    const body = { ...newStudent("7002"), email: "someone@gmail.com" };
    expect((await request("POST", "/api/register", { body })).status).toBe(400);
  });

  it("refuses an email or roll number that is already registered", async () => {
    const details = newStudent("7004");
    await request("POST", "/api/register", { body: details });

    const sameEmail = await request("POST", "/api/register", { body: { ...details, rollNumber: "7005" } });
    expect(sameEmail).toMatchObject({ status: 400, body: { message: "Email already registered" } });

    const sameRollNumber = await request("POST", "/api/register", { body: { ...details, email: "other@snu.edu.in" } });
    expect(sameRollNumber).toMatchObject({ status: 400, body: { message: "Roll number already registered" } });
  });

  it("does not let anyone register as an admin", async () => {
    const { body } = await request("POST", "/api/register", { body: { ...newStudent("7003"), isAdmin: true, role: "admin" } });

    expect(body.user.isAdmin).toBe(false);
    expect((await request("GET", "/api/admin/auctions", { token: body.token })).status).toBe(403);
  });

  it.each([{}, [], { email: 123, password: "x" }, { email: "a@snu.edu.in", password: { a: 1 } }])(
    "answers a malformed login (%j) with a clear error",
    async (body) => {
      const response = await request("POST", "/api/login", { body });
      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(expect.any(String));
    },
  );

  it("blocks password guessing after 10 wrong tries", async () => {
    const guess = () => request("POST", "/api/login", { body: { email: "victim@snu.edu.in", password: "wrong" } });

    for (let attempt = 0; attempt < 10; attempt++) expect((await guess()).status).toBe(401);
    expect((await guess()).status).toBe(429);
  });
});

describe("admin access", () => {
  const adminRoutes = [
    ["GET", "/api/admin/auctions"],
    ["GET", "/api/admin/complaints"],
    ["PATCH", "/api/admin/complaints/1"],
    ["POST", "/api/admin/auctions/1/end"],
  ];

  it.each(adminRoutes)("%s %s is refused without an admin login", async (method, path) => {
    expect((await request(method, path)).status).toBe(401);
    expect((await request(method, path, { token: student.token })).status).toBe(403);
  });

  it("works for admins", async () => {
    expect((await request("GET", "/api/admin/auctions", { token: admin.token })).status).toBe(200);
    expect((await request("GET", "/api/admin/complaints", { token: admin.token })).status).toBe(200);
  });

  it("refuses forged and expired tokens", async () => {
    const claims = { studentId: admin.id, role: "admin" };
    const tokens = [
      jwt.sign(claims, "a-guess"),
      jwt.sign(claims, "cyclehub-secret-key-change-in-production"), // Was once public in this repo
      jwt.sign(claims, "", { algorithm: "none" }),
      jwt.sign(claims, process.env.JWT_SECRET!, { expiresIn: -1 }),
    ];
    for (const token of tokens) {
      expect((await request("GET", "/api/admin/auctions", { token })).status).toBe(401);
    }
  });

  it("does not end an auction when a student asks", async () => {
    const auction = await createAuction(student);

    await request("POST", `/api/admin/auctions/${auction}/end`, { token: student.token });
    expect((await getAuctionRow(auction)).ended_at).toBeNull();
  });
});
