import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/brand";
import { SignInForm } from "@/components/auth/signin-form";
import { currentUser, safeRedirect } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignIn({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  const next = safeRedirect(typeof sp.next === "string" ? sp.next : null);
  if (await currentUser()) redirect(next);
  return (
    <PageShell>
      <div className="wrap page stack-lg">
        <h1 className="display h1 overprint">Find your stories.</h1>
        {sp.expired ? <p className="field-error">That link has expired or was already used, so here&apos;s a fresh one.</p> : null}
        <p>There are no passwords. Pop in the email you saved your speech with and we&apos;ll send you a link.</p>
        <SignInForm next={next} />
      </div>
    </PageShell>
  );
}
