import type { Metadata } from "next";
import { PageShell } from "@/components/brand";
import { redeemSignInAction } from "@/app/actions/organiser";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function Callback({ searchParams }: PageProps<"/auth/callback">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  return (
    <PageShell footer={false}>
      <div className="wrap page stack-lg">
        <h1 className="display h1">Welcome back.</h1>
        <p>Tap the button and we&apos;ll take you to your stories.</p>
        <form action={redeemSignInAction}>
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="btn">Take me to my stories</button>
        </form>
      </div>
    </PageShell>
  );
}
