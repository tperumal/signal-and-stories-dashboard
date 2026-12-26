import "server-only";
import { getAdminAuth } from "./firebase-admin";

// Checking a story costs money, so only the people listed in ALLOWED_EMAILS can do it.
// With no list, nobody can. Only list emails that already have an account.
export async function canCheck(request: Request): Promise<"yes" | "signed-out" | "not-invited"> {
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token || !process.env.FIREBASE_PROJECT_ID) return "signed-out";
  const allowed = (process.env.ALLOWED_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  try {
    const { email } = await getAdminAuth().verifyIdToken(token);
    return email && allowed.includes(email.toLowerCase()) ? "yes" : "not-invited";
  } catch {
    return "signed-out";
  }
}
