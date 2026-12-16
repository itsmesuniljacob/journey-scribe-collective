// Verifies the `sanity-webhook-signature` header: "t=<ms>,v1=<base64url HMAC-SHA256>",
// where the signed content is "<t>.<raw body>".

export const SANITY_SIGNATURE_HEADER = "sanity-webhook-signature";

export async function isValidSanitySignature(
  rawBody: string,
  header: string | null,
  secret: string,
): Promise<boolean> {
  const match = header?.trim().match(/^t=(\d+)[, ]+v1=([A-Za-z0-9_-]+)$/);
  if (!match) return false;
  const [, timestamp, signature] = match;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    const binary = atob(signature.replace(/-/g, "+").replace(/_/g, "/"));
    bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return false;
  }
  return crypto.subtle.verify("HMAC", key, bytes, encoder.encode(`${timestamp}.${rawBody}`));
}
