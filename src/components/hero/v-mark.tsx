import { LogoMark } from "@/components/brand/logo-mark";
import { cn } from "@/lib/cn";

/**
 * The flat logo in the hero (spec 0012): the eye and the V's four facets,
 * drawn as SVG on the server from the same geometry the 3D moment
 * assembles. Two layers, so that when the 3D canvas takes over the facets
 * (`facetsClassName` fades them), the eye stays in place under the canvas.
 * Decorative, and never mirrored in RTL.
 */
export function VMark({
  className,
  facetsClassName,
}: {
  className?: string;
  facetsClassName?: string;
}) {
  return (
    <div aria-hidden="true" className={cn("relative", className)}>
      <LogoMark part="eye" className="w-full" />
      <LogoMark
        part="facets"
        className={cn("absolute inset-0 size-full", facetsClassName)}
      />
    </div>
  );
}
