import { useFormValue, type StringInputProps } from "sanity";

import { servicePageChoices } from "@/lib/services/page-names";

const text = (value: unknown) => (typeof value === "string" ? value : null);

/**
 * The "Page" choice of a service (spec 0023, AC-2): Sanity's own select,
 * listing only the pages made for the service's side.
 */
export function ServicePageInput(props: StringInputProps) {
  const side = text(useFormValue(["side"]));
  const list = servicePageChoices(side, props.value).map(
    ({ value, title }) => ({ value, title }),
  );
  return props.renderDefault({
    ...props,
    schemaType: {
      ...props.schemaType,
      options: { ...props.schemaType.options, list },
    },
  });
}
