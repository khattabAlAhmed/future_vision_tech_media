// Who asks for a file of the identity (spec 0023.6, AC-B9), in the list's order.

export const people = [
  "printer",
  "signMaker",
  "developer",
  "social",
  "employee",
  "designer",
] as const;
export type Person = (typeof people)[number];
