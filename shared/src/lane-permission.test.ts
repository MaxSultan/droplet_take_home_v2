import { describe, expect, it } from "vitest";
import { canStartCrossing } from "./lane-permission.js";
import type { ApproachLights } from "./types.js";

describe("lane permission", () => {
  describe("left lane", () => {
    it("allows crossing when the left turn light is green", () => {
      const lights: ApproachLights = { main: "red", left: "green" };
      expect(canStartCrossing("left", lights)).toBe(true);
    });

    it("denies crossing when the left turn light is red", () => {
      const lights: ApproachLights = { main: "green", left: "red" };
      expect(canStartCrossing("left", lights)).toBe(false);
    });

    it("allows crossing when the left turn light is yellow", () => {
      const lights: ApproachLights = { main: "green", left: "yellow" };
      expect(canStartCrossing("left", lights)).toBe(true);
    });
  });

  describe("straight lane", () => {
    it("allows crossing when the main light is green", () => {
      const lights: ApproachLights = { main: "green", left: "red" };
      expect(canStartCrossing("straight", lights)).toBe(true);
    });

    it("denies crossing when the main light is red", () => {
      const lights: ApproachLights = { main: "red", left: "green" };
      expect(canStartCrossing("straight", lights)).toBe(false);
    });

    it("allows crossing when the main light is yellow", () => {
      const lights: ApproachLights = { main: "yellow", left: "red" };
      expect(canStartCrossing("straight", lights)).toBe(true);
    });
  });

  describe("right lane", () => {
    it("allows crossing when the main through light is green", () => {
      const lights: ApproachLights = { main: "green", left: "red" };
      expect(canStartCrossing("right", lights)).toBe(true);
    });

    it("denies crossing when the main through light is red", () => {
      const lights: ApproachLights = { main: "red", left: "green" };
      expect(canStartCrossing("right", lights)).toBe(false);
    });
  });
});
