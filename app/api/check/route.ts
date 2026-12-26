import { canCheck } from "@/lib/access";
import { checkStory } from "@/lib/check";
import { getData } from "@/lib/fred";

export const maxDuration = 60;

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const access = await canCheck(request);
  if (access === "signed-out") return fail("Sign in to check a story.", 401);
  if (access === "not-invited") return fail("Checking stories is invite only for now.", 403);

  const body = await request.json().catch(() => null);
  const story = typeof body?.story === "string" ? body.story.trim() : "";
  if (!story) return fail("Paste a headline first.", 400);
  if (story.length > 1500) return fail("That’s a bit long. Paste the headline or one paragraph.", 400);

  try {
    return Response.json(await checkStory(story, await getData()));
  } catch (error) {
    console.error("Check failed:", (error as Error).message);
    return fail("That didn’t work. Try again in a minute.", 502);
  }
}
