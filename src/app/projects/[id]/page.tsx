import type { Metadata } from "next";
import Link from "next/link";
import { requireOrganiser } from "@/lib/organiser-page";
import { isUnlocked, latestDraft, loadStories, minStoriesFor } from "@/lib/projects";
import { inviteMessage, possessive, shortLink, speechPhrase, questionsFor } from "@/lib/copy";
import { daysUntil, formatWeddingDate, isLate } from "@/lib/dates";
import { env } from "@/lib/env";
import { visitorPricing } from "@/lib/visitor-pricing";
import { PageShell, SiteHeader } from "@/components/brand";
import { Countdown, Napkin, TabCount } from "@/components/signature";
import { CopyInvite, NudgeTool } from "@/components/organiser/share-tools";
import { AutoRefresh, ClaimForm, DeleteForm, DetailsForm, SavedNotice } from "@/components/organiser/forms";
import { AnswerToggles, HideContribution } from "@/components/organiser/story-actions";
import { daysUntilExpiry } from "@/lib/contribute";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your stories", robots: { index: false, follow: false } };

export default async function Dashboard({ params, searchParams }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { project, claimed } = await requireOrganiser(id, `/projects/${id}`);
  const { contributions, stories } = await loadStories(project.id);
  const draft = await latestDraft(project.id);
  const days = daysUntil(project.weddingDate);
  const late = isLate(project.weddingDate);
  const min = minStoriesFor(project);
  const usable = stories.filter((s) => !s.skipped).length;
  const link = `${env.appUrl}/p/${project.contributorToken}`;
  const message = inviteMessage({ role: project.role, honoree: project.honoreeName, link: shortLink(env.appUrl, project.contributorToken), late, intro: project.inviteIntro });
  const questions = questionsFor(project.role, project.honoreeName, project.partnerName);
  const qLabel = (key: string, fallback: string) => questions.find((q) => q.key === key)?.text ?? fallback;
  const unlocked = isUnlocked(project);
  const expiresIn = daysUntilExpiry(project);
  const names = contributions.filter((c) => c.approved && c.name).map((c) => c.name as string);

  return (
    <PageShell
      header={
        <SiteHeader
          right={
            <nav className="nav" aria-label="Project">
              <Link href="/projects">All speeches</Link>
            </nav>
          }
        />
      }
    >
      {sp.saved ? <SavedNotice /> : null}
      <AutoRefresh />
      <div className="wrap page stack-xl">
        <section className="stack">
          <span className="label">{speechPhrase(project.role, project.honoreeName)}</span>
          <div className="dash-top">
            <TabCount count={stories.length} />
            <Countdown days={days} dateLabel={formatWeddingDate(project.weddingDate)} />
          </div>
          {names.length > 0 ? (
            <p className="soft">
              {names.length === 1
                ? `${names[0]} has sent stories so far.`
                : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} have sent stories so far.`}
            </p>
          ) : null}
        </section>

        {!claimed ? (
          <section className="box-butter stack">
            <h2 className="h3">Save this so you don&apos;t lose the stories.</h2>
            <p className="small">
              Right now these stories only live on this device. Add your email and we&apos;ll keep them safe and send you one short update a day when new ones arrive. If you don&apos;t, the link closes in {expiresIn} {expiresIn === 1 ? "day" : "days"}.
            </p>
            <ClaimForm projectId={project.id} />
          </section>
        ) : null}

        <section className="stack">
          {late ? (
            <>
              <h2 className="display h2">Send it to your three closest tonight.</h2>
              <p>
                With {days === 0 ? "the wedding today" : `${days} ${days === 1 ? "day" : "days"} to go`}, the best stories will come from the few people who know {project.honoreeName} best. You can write the speech with as few as {min} stories.
              </p>
            </>
          ) : (
            <h2 className="display h2">Keep the stories coming.</h2>
          )}
          <NudgeTool projectId={project.id} />
          <details className="details">
            <summary>Get the first message and link again</summary>
            <div className="stack-sm" style={{ paddingTop: 8 }}>
              <div className="message-box">
                <p className="small">{message}</p>
              </div>
              <CopyInvite projectId={project.id} message={message} label="Copy the message again" />
              <p className="small soft">
                Your link is <a href={link}>{link.replace(/^https?:\/\//, "")}</a>
              </p>
            </div>
          </details>
        </section>

        <hr className="perf" />

        <section className="stack-lg">
          {contributions.length === 0 ? (
            <div className="stack">
              <h2 className="display h1 overprint">The tab is open.</h2>
              <p>When friends send stories about {project.honoreeName}, they&apos;ll land here, and only you will see them.</p>
              <CopyInvite projectId={project.id} message={message} label="Copy and send to the group" />
            </div>
          ) : (
            <>
              <h2 className="display h2">What they told you.</h2>
              {contributions.map((c) => {
                const who = c.name ? `${c.name}${c.relationship ? `, ${c.relationship}` : ""}` : "Someone who didn't leave a name";
                return (
                  <div key={c.id} className={`contributor-group ${c.approved ? "" : "muted-block"}`}>
                    <div className="napkin-list">
                      {c.answers.map((a) => (
                        <Napkin key={a.id} id={a.id} question={qLabel(a.questionKey, a.questionText)} by={who} className="slide-in">
                          <p className="story-text">{a.editedText ?? a.tidiedText}</p>
                          {c.approved ? <AnswerToggles projectId={project.id} answerId={a.id} starred={a.starred} skipped={a.skipped} /> : null}
                        </Napkin>
                      ))}
                      {c.answers.length === 0 ? (
                        <Napkin id={c.id} by={who}>
                          <p className="soft">{c.name ?? "They"} started but their recordings are still being written up. Check back in a minute.</p>
                        </Napkin>
                      ) : null}
                    </div>
                    <HideContribution projectId={project.id} contributionId={c.id} hidden={!c.approved} name={c.name ?? "this person"} />
                  </div>
                );
              })}
            </>
          )}
        </section>

        <hr className="perf" />

        <section className="stack">
          <h2 className="display h2">{draft ? "Your speech." : "Ready when you are."}</h2>
          {draft ? (
            <>
              <p>Your draft is saved, and you can keep editing it right up to the day.</p>
              <Link className="btn" href={`/projects/${project.id}/draft`}>Open my draft</Link>
              <Link className="btn2" href={`/projects/${project.id}/write`}>Change the length or tone</Link>
            </>
          ) : usable >= min ? (
            <>
              <p>
                You&apos;ve got {usable} {usable === 1 ? "story" : "stories"} to write from. {unlocked ? "Your draft is unlocked." : `Collecting is free, and the draft is a one-off ${(await visitorPricing()).speech.label}.`} You can still collect more afterwards.
              </p>
              <Link className="btn" href={`/projects/${project.id}/write`}>Write my speech</Link>
            </>
          ) : (
            <p>
              Once you have {min} stories, we can write {possessive(project.honoreeName)} speech from them. You have {usable} so far.
            </p>
          )}
        </section>

        <details className="details">
          <summary>Your details and privacy</summary>
          <div className="stack-lg" style={{ paddingTop: 8 }}>
            <DetailsForm projectId={project.id} organiserName={project.organiserName} partnerName={project.partnerName} weddingDate={project.weddingDate} honoree={project.honoreeName} />
            <p className="small soft">
              Only you can see these stories. We delete them twelve months after the wedding, or straight away if you ask.
            </p>
            <DeleteForm projectId={project.id} honoree={project.honoreeName} />
          </div>
        </details>
      </div>
    </PageShell>
  );
}
