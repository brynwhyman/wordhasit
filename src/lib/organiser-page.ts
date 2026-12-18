import "server-only";
import { notFound, redirect } from "next/navigation";
import { organiserAccess } from "./projects";
import { currentUser } from "./auth";

/** Load a project for an organiser page, or send them to sign in. */
export async function requireOrganiser(projectId: string, path: string) {
  const access = await organiserAccess(projectId);
  if (access) return access;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(path)}`);
  notFound();
}
