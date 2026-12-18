/**
 * Email templates: paper background, cobalt display headline, ink body, one
 * cobalt button. Inline styles only, system font fallbacks are fine in email.
 * Colours are the design tokens written out, because email clients don't do
 * CSS variables.
 */
const T = {
  paper: "#F7F8FC",
  surface: "#FFFFFF",
  ink: "#0C0F2E",
  inkSoft: "#5A6080",
  cobalt: "#1F3DD9",
  butter: "#FFE14D",
};

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function layout(opts: { headline: string; paragraphs: string[]; button?: { label: string; href: string }; extraHtml?: string; footer?: string }) {
  const paras = opts.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font:400 17px/26px -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${T.ink}">${esc(p)}</p>`)
    .join("");
  const button = opts.button
    ? `<a href="${esc(opts.button.href)}" style="display:inline-block;background:${T.cobalt};color:${T.paper};border:2px solid ${T.ink};border-radius:6px;padding:14px 22px;font:700 17px/1.2 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;text-decoration:none">${esc(opts.button.label)}</a>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:${T.paper}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${T.paper}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding-bottom:20px;font:900 20px/1 Impact,'Arial Narrow',sans-serif;letter-spacing:0.02em;text-transform:uppercase;color:${T.cobalt}">Word Has It</td></tr>
<tr><td style="border-top:2px dashed ${T.ink};padding-top:24px">
<h1 style="margin:0 0 18px;font:900 36px/36px Impact,'Arial Narrow',sans-serif;text-transform:uppercase;color:${T.cobalt}">${esc(opts.headline)}</h1>
${paras}${opts.extraHtml ?? ""}${button}
<p style="margin:28px 0 0;font:400 14px/20px -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${T.inkSoft}">${esc(opts.footer ?? "Word Has It helps wedding speakers collect stories from friends and family.")}</p>
</td></tr></table></td></tr></table></body></html>`;
}

function text(headline: string, paragraphs: string[], button?: { label: string; href: string }) {
  return [headline, "", ...paragraphs.flatMap((p) => [p, ""]), button ? `${button.label}: ${button.href}` : ""].join("\n").trim();
}

export function magicLinkEmail(link: string) {
  const headline = "Here's your sign-in link.";
  const paragraphs = ["Tap the button to open your stories. The link works once and expires in an hour.", "If you didn't ask for this, you can ignore it."];
  const button = { label: "Open my stories", href: link };
  return { subject: "Your Word Has It sign-in link", html: layout({ headline, paragraphs, button }), text: text(headline, paragraphs, button) };
}

export function projectSavedEmail(opts: { honoree: string; dashboardLink: string; contributorLink: string }) {
  const headline = "Your stories have a home.";
  const paragraphs = [
    `We'll keep everything people send about ${opts.honoree} here, and email you a short digest on days when new stories arrive.`,
    `If you need the link for the group chat again, it's ${opts.contributorLink}.`,
  ];
  const button = { label: "Open the dashboard", href: opts.dashboardLink };
  return { subject: `Stories for ${opts.honoree} will arrive here`, html: layout({ headline, paragraphs, button }), text: text(headline, paragraphs, button) };
}

export function digestEmail(opts: { honoree: string; names: string[]; total: number; dashboardLink: string }) {
  const n = opts.names.length;
  const who = n === 1 ? `${opts.names[0]} has` : n === 2 ? `${opts.names[0]} and ${opts.names[1]} have` : `${opts.names.slice(0, -1).join(", ")} and ${opts.names[n - 1]} have`;
  const headline = `Tab: ${opts.total} ${opts.total === 1 ? "story" : "stories"}`;
  const paragraphs = [`${who} sent ${n === 1 ? "a story" : "stories"} about ${opts.honoree} since yesterday.`, "Open the dashboard to read them."];
  const button = { label: "Read the new stories", href: opts.dashboardLink };
  return {
    subject: n === 1 ? `${opts.names[0]} sent a story about ${opts.honoree}` : `${n} new stories about ${opts.honoree}`,
    html: layout({ headline, paragraphs, button }),
    text: text(headline, paragraphs, button),
  };
}

export function postWeddingEmail(opts: { contributorName: string | null; organiser: string; honoree: string; startLink: string }) {
  const hi = opts.contributorName ? `Hi ${opts.contributorName}, ` : "";
  const headline = "The speech happened.";
  const paragraphs = [
    `${hi}${opts.organiser} gave the speech at ${possessiveSafe(opts.honoree)} wedding, and your story helped.`,
    "If you're ever the one giving a speech, Word Has It is free to start, and it'll go and collect the stories for you.",
    "This is the only email we'll send you.",
  ];
  const button = { label: "Start your own", href: opts.startLink };
  return { subject: `${opts.organiser} gave the speech for ${opts.honoree}`, html: layout({ headline, paragraphs, button }), text: text(headline, paragraphs, button) };
}

export function keepsakeReadyEmail(opts: { honoree: string; keepsakeLink: string }) {
  const headline = "The keepsake is ready.";
  const paragraphs = [`Every story people sent about ${opts.honoree} is in it, with their names. Send this link to ${opts.honoree} whenever you like.`];
  const button = { label: "Open the keepsake", href: opts.keepsakeLink };
  return { subject: `The keepsake for ${opts.honoree} is ready`, html: layout({ headline, paragraphs, button }), text: text(headline, paragraphs, button) };
}

function possessiveSafe(n: string) {
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}
