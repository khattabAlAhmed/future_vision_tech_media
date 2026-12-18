/** The drawing's title block at the end of a Built page (spec 0019.1, AC-D5). */
export function TitleBlock({
  label,
  rows,
}: {
  label: string;
  rows: readonly { term: string; value: string | null | undefined }[];
}) {
  const filled = rows.filter((row) => row.value?.trim());
  if (filled.length === 0) return null;
  return (
    <dl
      aria-label={label}
      className="grid grid-cols-2 border border-(--drawing-line) text-caption sm:grid-cols-5"
    >
      {filled.map((row) => (
        <div
          key={row.term}
          className="flex flex-col gap-1 border-(--drawing-line) p-3 not-last:border-e max-sm:border-b"
        >
          <dt className="label-mono text-(--drawing-label) latin:uppercase">
            {row.term}
          </dt>
          <dd className="font-semibold text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
