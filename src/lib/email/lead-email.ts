import type { LeadMeta } from "@/lib/leads/handle";
import type { Interest, Lead } from "@/lib/leads/parse";

// The team's new request email (spec 0016), plain text, labels in both
// languages so anyone on the team reads it. Pure: the sender lives apart.

const interestLabel: Record<Interest, string> = {
  built: "تقنية / Tech",
  seen: "إعلام / Media",
  both: "تقنية وإعلام / Tech and media",
  unsure: "غير محدد / Not sure yet",
};

const marketLabel = { ye: "اليمن / Yemen", sa: "السعودية / Saudi Arabia" };

export function leadEmail(
  lead: Lead,
  meta: LeadMeta,
): { subject: string; text: string } {
  const reference = meta.reference ? ` ${meta.reference}` : "";
  const subject = `طلب جديد / New request${reference}: ${lead.name}`;
  const rows: [string, string | null][] = [
    ["المرجع / Reference", meta.reference ?? "غير محفوظ / not stored"],
    ["الاسم / Name", lead.name],
    ["البريد / Email", lead.email],
    ["الهاتف / Phone", lead.phone],
    ["الجهة / Company", lead.company],
    ["الاهتمام / Interest", interestLabel[lead.interest]],
    ["السوق / Market", marketLabel[meta.market]],
    ["اللغة / Language", meta.locale === "ar" ? "العربية / Arabic" : "English"],
    ["الصفحة / Page", meta.page],
    ["الوقت / Time (UTC)", new Date(meta.now).toISOString()],
  ];
  const text = [
    ...rows.flatMap(([label, value]) => (value ? [`${label}: ${value}`] : [])),
    "",
    "الرسالة / Message:",
    lead.message,
    "",
    meta.reference
      ? "محفوظ في قاعدة بيانات الطلبات / Stored in the lead database."
      : "تنبيه: لم يُحفظ الطلب في قاعدة البيانات، احتفظ بهذه الرسالة. / Warning: not stored in the database, keep this email.",
  ].join("\n");
  return { subject, text };
}
