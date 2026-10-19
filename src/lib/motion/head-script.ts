import { readChoice, readSignals, resolveLevel } from "./level";

// The blocking <head> script (spec 0005, AC-1). Built from the same functions
// the client store uses, so the rules exist once. Each function is wrapped as
// an expression, so a minifier renaming it changes nothing. Static text: no
// visitor input is ever written into it.

// Runs of whitespace become one space, to stay under 1.5 KB whatever the
// compiler's formatting. Safe: no string in these functions holds two spaces.
const source = (fn: (...args: never[]) => unknown) =>
  String(fn).replace(/\s+/g, " ");

export const motionHeadScript = `(function(){var d=document.documentElement;try{var c=(${source(readChoice)})(document.cookie);d.setAttribute("data-motion",(${source(resolveLevel)})((${source(readSignals)})(c)))}catch(e){d.setAttribute("data-motion","light")}d.setAttribute("data-motion-ready","")})()`;
