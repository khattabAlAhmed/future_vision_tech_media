/** A Built section's aside: the index ("02") and the section's name. */
export function AsideIndex({ index, name }: { index: string; name: string }) {
  return (
    <p className="flex items-baseline gap-3 text-caption text-(--drawing-label) lg:flex-col lg:gap-1">
      <span className="label-mono text-heading-3 leading-none">{index}</span>
      <span className="label-mono latin:uppercase">{name}</span>
    </p>
  );
}
