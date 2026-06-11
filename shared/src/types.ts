export type MainLight = "red" | "yellow" | "green";
export type LeftTurnLight = MainLight | "flashing_orange";
export type LaneType = "left" | "straight" | "right";
export type DirectionType = "North" | "South" | "East" | "West";

export type ApproachLights = {
  main: MainLight;
  left: LeftTurnLight;
};

export type PhaseLights = Record<DirectionType, ApproachLights>;
