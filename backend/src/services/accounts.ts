import bcrypt from "bcryptjs";
import { z } from "zod";
import { execute, pool, query } from "../db.js";
import { generateToken } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { registerSchema } from "../validation.js";

type StudentRow = {
  student_id: string;
  name: string;
  email: string | null;
  contact_number: string | null;
  password_hash: string;
  hostel: string | null;
  branch: string | null;
  year: string | null;
  is_admin: number;
};

const toProfile = (row: StudentRow, role: string) => ({
  id: row.student_id,
  name: row.name,
  email: row.email,
  contact: row.contact_number,
  rollNumber: row.student_id,
  branch: row.branch,
  year: row.year,
  hostel: row.hostel,
  role,
  isAdmin: role === "admin",
});

function startSession(row: StudentRow) {
  const role = row.is_admin ? "admin" : "student";
  return { user: toProfile(row, role), token: generateToken(row.student_id, role) };
}

const findStudent = async (id: string): Promise<StudentRow | undefined> =>
  (await query<StudentRow>(pool, "SELECT * FROM student WHERE student_id = ?", [id]))[0];

export async function register(details: z.infer<typeof registerSchema>) {
  const { name, email, contact, password, rollNumber, branch, year, hostel } = details;

  const taken = await query(pool, "SELECT 1 FROM student WHERE email = ?", [email]);
  if (taken.length > 0) throw new HttpError(400, "Email already registered");
  if (await findStudent(rollNumber)) throw new HttpError(400, "Roll number already registered");

  await execute(
    pool,
    `INSERT INTO student (student_id, name, email, contact_number, password_hash, branch, year, hostel)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [rollNumber, name, email, contact, await bcrypt.hash(password, 10), branch, year, hostel],
  );
  return startSession((await findStudent(rollNumber))!);
}

export async function logIn(email: string, password: string) {
  const [student] = await query<StudentRow>(pool, "SELECT * FROM student WHERE email = ?", [email]);

  if (!student || !(await bcrypt.compare(password, student.password_hash))) {
    throw new HttpError(401, "Invalid email or password");
  }
  return startSession(student);
}

export async function getProfile(studentId: string, role: string) {
  const student = await findStudent(studentId);
  if (!student) throw new HttpError(404, "User not found");
  return toProfile(student, role);
}
