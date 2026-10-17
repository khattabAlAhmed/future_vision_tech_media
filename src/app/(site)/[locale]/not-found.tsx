import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-bold">
        <span lang="ar">الصفحة غير موجودة</span>
        {" · "}
        <span lang="en">Page not found</span>
      </h1>
      <p className="flex gap-6">
        <Link href="/ar" lang="ar" className="underline">
          العربية
        </Link>
        <Link href="/en" lang="en" className="underline">
          English
        </Link>
      </p>
    </main>
  );
}
