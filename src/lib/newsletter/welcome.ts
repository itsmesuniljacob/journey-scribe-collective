import * as React from "react";
import { render } from "@react-email/render";
import { template } from "@/lib/email-templates/newsletter-welcome";
import { sendEmail } from "./resend";

// Server-only.

export async function sendWelcomeEmail(email: string): Promise<void> {
  const element = React.createElement(template.component);
  await sendEmail({
    to: email,
    subject: template.subject,
    html: await render(element),
    text: await render(element, { plainText: true }),
    idempotencyKey: `newsletter-welcome-${email}`,
  });
}
