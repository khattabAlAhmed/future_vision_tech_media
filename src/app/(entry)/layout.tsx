import type { Metadata } from "next";

import "../(site)/globals.css";

export const metadata: Metadata = {
  title: "فيوتشر فيجن | تقنية وإعلام · Future Vision | Tech & Media",
};

// Minimal root layout for "/" only. Arabic first, English parts marked lang="en".
export default function EntryLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
