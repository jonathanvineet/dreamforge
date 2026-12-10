import { anvil, arm, bag, bulb, chat, checklist, circuit, code, cube, drone, gears, globe, logo, network, pin, printer, shield, stars, vase, wave, bars, browser, chip, caliper } from "@/components/landing/shapes";

/** Every shape the dots can take on the inner pages. A page asks for one with <DotStage shape="…" />. */
export const SHAPE_KEYS = ["logo", "anvil", "circuit", "code", "network", "vase", "gears", "drone", "arm", "cube", "globe", "wave", "bars", "bag", "printer", "chat", "pin", "shield", "checklist", "bulb", "browser", "chip", "caliper", "stars"] as const;
export type ShapeKey = (typeof SHAPE_KEYS)[number];
export const isShape = (k: string | undefined): k is ShapeKey => !!k && (SHAPE_KEYS as readonly string[]).includes(k);

export async function buildShape(k: ShapeKey, n: number): Promise<Float32Array> {
  switch (k) {
    case "logo": return logo(n);
    case "anvil": return anvil(n).points;
    case "circuit": return circuit(n);
    case "code": return code(n);
    case "network": return network(n);
    case "vase": return vase(n);
    case "gears": return gears(n);
    case "drone": return drone(n);
    case "arm": return arm(n);
    case "cube": return cube(n);
    case "globe": return globe(n);
    case "wave": return wave(n);
    case "bars": return bars(n);
    case "bag": return bag(n);
    case "printer": return printer(n);
    case "chat": return chat(n);
    case "pin": return pin(n);
    case "shield": return shield(n);
    case "checklist": return checklist(n);
    case "bulb": return bulb(n);
    case "browser": return browser(n);
    case "chip": return chip(n);
    case "caliper": return caliper(n);
    default: return stars(n);
  }
}
