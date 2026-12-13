export const sessionCookie = "kab-session";

export function backendRequest(path: string, init: RequestInit = {}) {
  const base = new URL(process.env.LARAVEL_GO_URL || "http://127.0.0.1:8000");
  return fetch(new URL(path, base), {
    ...init,
    cache: "no-store",
    redirect: "error",
  });
}
