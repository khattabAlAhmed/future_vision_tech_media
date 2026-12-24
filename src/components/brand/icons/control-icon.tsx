import { IconSvg, type IconBaseProps, type IconSize } from "./icon-svg";
import type { InterfaceIcon } from "./shapes";
import { interfaceShapes } from "./shapes-interface";
import { playerShapes } from "./shapes-player";

const controlShapes = { ...interfaceShapes, ...playerShapes };

export type ControlIconName = keyof typeof controlShapes;

export type ControlIconProps = IconBaseProps &
  (
    | { name: InterfaceIcon; size?: IconSize }
    | { name: ControlIconName; size?: Exclude<IconSize, "xs"> }
  );

/**
 * An icon of a control: the interface icons, play and pause. The same drawing
 * as `BrandIcon`, for client components, which would otherwise bring all 43
 * shapes into the browser's code (icon-imports.test.ts holds them to it).
 */
export function ControlIcon({ name, ...props }: ControlIconProps) {
  return <IconSvg name={name} shape={controlShapes[name]} {...props} />;
}
