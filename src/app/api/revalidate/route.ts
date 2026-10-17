import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { parseBody } from "next-sanity/webhook";

type WebhookPayload = { _type?: string };

// Sanity GROQ webhook on the production dataset (projection `{_type}`).
// Every cached read is tagged with the `_type`s it reads, so this refreshes
// exactly the pages that use the changed type.
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return new Response("Missing SANITY_REVALIDATE_SECRET", { status: 500 });
  }

  try {
    const { isValidSignature, body } = await parseBody<WebhookPayload>(
      req,
      secret,
      true,
    );

    if (!isValidSignature) {
      return new Response("Invalid signature", { status: 401 });
    }
    if (!body?._type) {
      return new Response("Missing _type", { status: 400 });
    }

    revalidateTag(body._type, "max");
    return Response.json({ revalidated: body._type });
  } catch (err) {
    console.error("Sanity revalidate webhook failed", err);
    return new Response("Webhook error", { status: 500 });
  }
}
