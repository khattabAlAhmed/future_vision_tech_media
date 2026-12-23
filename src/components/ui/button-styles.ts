import { cva, type VariantProps } from "class-variance-authority";

/**
 * The button look, exported so client components can style a React Aria
 * Button the same way. Pair it with a <FacetLayer /> child unless ghost.
 * The fill and border are the facet layer's custom properties; they read
 * the tone variables (`--accent`, not `--color-accent`), which follow a
 * light section, while the `--color-*` aliases resolve once at the root.
 *
 * The declarations live in globals.css (`.btn`), so a button costs the page
 * a few bytes, not its whole class list each time (spec 0010, R-5). A
 * utility passed beside them still wins.
 */
export const buttonStyles = cva("btn", {
  variants: {
    variant: {
      primary: "facet btn-primary",
      secondary: "facet btn-secondary",
      ghost: "btn-ghost",
    },
    size: {
      sm: "btn-sm",
      md: "btn-md",
      lg: "btn-lg",
    },
  },
  compoundVariants: [{ variant: "ghost", className: "px-2" }],
  defaultVariants: { variant: "primary", size: "md" },
});

export type ButtonVariant = NonNullable<
  VariantProps<typeof buttonStyles>["variant"]
>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonStyles>["size"]>;
