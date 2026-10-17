import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

// Zoho Mail SMTP. Created on first use, not at import, so a build without SMTP vars still works.
// Node runtime only. Always `await` a send: a Vercel function freezes after it responds,
// so an unawaited send can be lost. Templates arrive with the contact form (feature 15).
let transport: Transporter | undefined;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See .env.example.`);
  }
  return value;
}

export function getTransport(): Transporter {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: requireEnv("SMTP_HOST"),
      port: Number(requireEnv("SMTP_PORT")),
      secure: true,
      auth: {
        user: requireEnv("SMTP_USER"),
        pass: requireEnv("SMTP_PASSWORD"),
      },
    });
  }
  return transport;
}
