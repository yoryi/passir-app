import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/constants";

export default async function HomePage() {
  const session = await readSession();
  if (!session) redirect("/login");
  redirect(ROLE_HOME[session.role]);
}
