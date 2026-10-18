import { isEdition } from "@/lib/i18n/editions";
import {
  fallbackResponse,
  internalHeader,
  notFoundResponse,
} from "@/lib/i18n/not-found-response";

// Any path under an edition that matches no page: that edition's 404 page in
// the HTML, with a real 404 status. Next answers HEAD from GET. Route
// handlers cannot read root params, so the edition comes from `params`
// (spec 0003/0001).
export async function GET(
  request: Request,
  { params }: RouteContext<"/[edition]/[...missing]">,
): Promise<Response> {
  if (request.headers.has(internalHeader)) return fallbackResponse(request);
  const { edition } = await params;
  return notFoundResponse(request, isEdition(edition) ? edition : null);
}
