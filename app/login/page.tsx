import { redirect } from "next/navigation";

/** Keep old /login links working; Clerk serves the actual sign-in UI at /sign-in. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next =
    params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/";

  redirect(
    next === "/"
      ? "/sign-in"
      : `/sign-in?redirect_url=${encodeURIComponent(next)}`,
  );
}
