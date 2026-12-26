import { z } from "zod";

// Length limits match the column sizes in database/schema.sql.
const EMAIL_DOMAIN = "@snu.edu.in";
const MAX_AMOUNT = 999_999;

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

const optionalText = (label: string, max: number) =>
  z
    .string({ error: `${label} must be text` })
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .nullish()
    .transform((value) => value || null);

const email = requiredText("Email", 45).refine((value) => value.endsWith(EMAIL_DOMAIN), {
  message: `Only ${EMAIL_DOMAIN} emails are allowed`,
});

export const idSchema = z.coerce
  .number({ error: "Invalid id" })
  .int("Invalid id")
  .positive("Invalid id")
  .max(2_147_483_647, "Invalid id");

export const loginSchema = z.object({
  email,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: requiredText("Name", 45),
  email,
  contact: requiredText("Contact number", 20),
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
  rollNumber: requiredText("Roll number", 20),
  branch: requiredText("Branch", 100),
  year: requiredText("Year", 20),
  hostel: optionalText("Hostel", 45),
});

export const bidSchema = z.object({
  amount: z
    .number({ error: "Bid must be a whole INR amount" })
    .int("Bid must be a whole INR amount")
    .positive("Bid must be a whole INR amount")
    .max(MAX_AMOUNT, `Bid cannot exceed ₹${MAX_AMOUNT.toLocaleString("en-IN")}`),
});

export const complaintSchema = z.object({
  description: requiredText("Complaint", 150),
});

export const complaintUpdateSchema = z.object({
  status: z
    .string({ error: "Invalid complaint status" })
    .trim()
    .toUpperCase()
    .pipe(z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"], { error: "Invalid complaint status" })),
  adminResponse: optionalText("Admin response", 255),
});

// Sent as multipart form data, so every value arrives as a string.
export const listingSchema = z.object({
  title: requiredText("Title", 100),
  brand: requiredText("Brand", 45),
  model: optionalText("Model", 45),
  year: z.coerce
    .number({ error: "Enter a valid year" })
    .int("Enter a valid year")
    .min(1900, "Enter a valid year")
    .refine((year) => year <= new Date().getFullYear() + 1, { message: "Enter a valid year" }),
  category: requiredText("Category", 45),
  condition: z.enum(["New", "Like New", "Good", "Fair"], { error: "Select a condition" }),
  color: optionalText("Color", 45),
  wheel: optionalText("Wheel size", 45),
  gears: optionalText("Gears", 45),
  brakes: optionalText("Brakes", 45),
  weight: z
    .string({ error: "Weight must be a number in kg" })
    .trim()
    .regex(/^(\d{1,3}(\.\d+)?(\s*kg)?)?$/i, "Weight must be a number in kg")
    .nullish()
    .transform((value) => (value ? parseFloat(value) : null)),
  // Forms send line breaks as two characters (CRLF), so count them the way the user sees them.
  description: z.preprocess(
    (value) => (typeof value === "string" ? value.replace(/\r\n/g, "\n") : value),
    optionalText("Description", 1000),
  ),
  basePrice: z.coerce
    .number({ error: "Enter a valid starting bid" })
    .int("Starting bid must be a whole INR amount")
    .positive("Starting bid must be more than ₹0")
    .max(MAX_AMOUNT, `Starting bid cannot exceed ₹${MAX_AMOUNT.toLocaleString("en-IN")}`),
  duration: z.coerce
    .number({ error: "Invalid auction duration" })
    .refine((hours) => [12, 24, 48, 72].includes(hours), { message: "Invalid auction duration" })
    .default(24),
});
