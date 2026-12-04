import type { Metadata } from "next";

import { OverviewPage, overviewSeo } from "@/components/overview/overview-page";
import { pageMetadata } from "@/lib/seo/metadata";

// The Seen overview (feature 11): every visible seen service, in
// dashboard order, in all four editions.
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await overviewSeo("seen"));
}

export default function Page() {
  return <OverviewPage side="seen" />;
}
