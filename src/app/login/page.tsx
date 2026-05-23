import { redirect } from "next/navigation";

/** Legacy path from Supabase magic-link flow — Clerk uses `/sign-in`. */
export default function LoginPage() {
  redirect("/sign-in");
}
