import type { Metadata } from "next";

// The Studio is never indexed, on any deployment (spec 0006, AC-4).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// The Studio's own root layout, kept apart from the site's styles and fonts.
export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
