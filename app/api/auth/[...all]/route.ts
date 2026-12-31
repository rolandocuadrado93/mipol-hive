// The addresses the login uses behind the scenes: /api/auth/sign-in, /api/auth/callback/google...
import { getAuth } from "@/data/auth";

async function handler(request: Request) {
  const auth = getAuth();
  return auth ? auth.handler(request) : Response.json({ code: "NOT_READY" }, { status: 503 });
}

export { handler as GET, handler as POST };
