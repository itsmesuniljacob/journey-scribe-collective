// Server-only: reads RESEND_API_KEY. Never import from client components.

const API = "https://api.resend.com";

// The domain must be verified in Resend.
export const FROM = "Wandering Lens <letters@news.wanderinglens.in>";
export const REPLY_TO = "notify@wanderinglens.in";

export class ResendError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

async function resend<T>(
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${requireEnv("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
      "User-Agent": "newsletter/1.0",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new ResendError(res.status, `Resend ${method} failed (${res.status}): ${detail}`);
  }
  return (await res.json()) as T;
}

/**
 * Creates or updates the contact and puts it in the newsletter segment.
 * `resubscribe` clears an earlier unsubscribe, so pass it only when the person
 * has just submitted the sign-up form.
 */
export async function addContact(email: string, { resubscribe = false } = {}): Promise<void> {
  const segmentId = requireEnv("RESEND_SEGMENT_ID");
  await resend("POST", "/contacts", { email, ...(resubscribe ? { unsubscribed: false } : {}) });
  await resend("POST", `/contacts/${encodeURIComponent(email)}/segments/${segmentId}`);
}

/** Sends one email to one person. Resend ignores repeats of the same idempotency key. */
export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
}): Promise<void> {
  await resend(
    "POST",
    "/emails",
    {
      from: FROM,
      reply_to: REPLY_TO,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    },
    { "Idempotency-Key": input.idempotencyKey },
  );
}

export async function createBroadcastDraft(input: {
  name: string;
  subject: string;
  html: string;
  text: string;
}): Promise<string> {
  const { id } = await resend<{ id: string }>("POST", "/broadcasts", {
    segment_id: requireEnv("RESEND_SEGMENT_ID"),
    name: input.name,
    from: FROM,
    reply_to: REPLY_TO,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
  return id;
}

/** Sends a draft. Does nothing if that broadcast has already left draft status. */
export async function sendBroadcastOnce(id: string): Promise<void> {
  const { status } = await resend<{ status: string }>("GET", `/broadcasts/${id}`);
  if (status !== "draft") return;
  await resend("POST", `/broadcasts/${id}/send`, {});
}
