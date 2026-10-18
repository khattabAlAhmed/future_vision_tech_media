import { cva, type VariantProps } from "class-variance-authority";

/**
 * The button look, exported so client components can style a React Aria
 * Button the same way. Pair it with a <FacetLayer /> child unless ghost.
 * The fill and border are the facet layer's custom properties; they read
 * the tone variables (`--accent`, not `--color-accent`), which follow a
 * light section, while the `--color-*` aliases resolve once at the root.
 */
export const buttonStyles = cva(
  [
    "relative isolate inline-flex max-w-full items-center justify-center gap-2 py-2 text-center font-sans font-semibold select-none",
    "transition-colors duration-150",
    "disabled:cursor-not-allowed data-disabled:cursor-not-allowed",
    "disabled:text-ink-muted data-disabled:text-ink-muted",
  ],
  {
    variants: {
      variant: {
        primary: [
          "facet text-on-accent [--facet-border:var(--accent-edge)] [--facet-fill:var(--accent)]",
          "hover:text-surface hover:[--facet-border:var(--ink)] hover:[--facet-fill:var(--ink)]",
          "disabled:[--facet-border:var(--line-subtle)] disabled:[--facet-fill:transparent]",
          "data-disabled:[--facet-border:var(--line-subtle)] data-disabled:[--facet-fill:transparent]",
        ],
        secondary: [
          "facet text-ink [--facet-border:var(--line)]",
          "hover:[--facet-border:var(--ink)] hover:[--facet-fill:var(--surface-raised)]",
          "disabled:[--facet-border:var(--line-subtle)] disabled:[--facet-fill:transparent]",
          "data-disabled:[--facet-border:var(--line-subtle)] data-disabled:[--facet-fill:transparent]",
        ],
        ghost: [
          "text-ink decoration-1 underline-offset-[0.2em]",
          "hover:underline disabled:no-underline data-disabled:no-underline",
        ],
      },
      size: {
        sm: "min-h-11 px-4 text-small",
        md: "min-h-12 px-6 text-small",
        lg: "min-h-14 px-8 text-body",
      },
    },
    compoundVariants: [{ variant: "ghost", className: "px-2" }],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonStyles>["variant"]
>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonStyles>["size"]>;
