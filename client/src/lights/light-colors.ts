import type { LeftTurnLight, MainLight } from "@traffic/shared";

export const LIGHT_COLORS: Record<MainLight | LeftTurnLight, number> = {
  red: 0xe74c3c,
  yellow: 0xf1c40f,
  green: 0x2ecc71,
  flashing_orange: 0xe67e22,
};

export const DIM_LIGHT_COLORS: Record<MainLight, number> = {
  red: 0x5c2e2e,
  yellow: 0x5c522e,
  green: 0x2e5c3a,
};
