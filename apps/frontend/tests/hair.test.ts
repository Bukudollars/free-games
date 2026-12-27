import { expect, it } from "vitest";
import { chooseHair } from "../src/lib/hair";

it("selects only scalp hair for female bodies", () => {
  expect(chooseHair("female", () => 0)).toEqual(["Hair_Long"]);
  expect(chooseHair("female", () => 0.99)).toEqual(["Hair_Buns"]);
});
it("rolls the Knight's beard independently of his hairstyle", () => {
  const rolls = [0.9, 0.1];
  expect(chooseHair("male", () => rolls.shift() ?? 0)).toEqual(["Hair_SimpleParted", "Hair_Beard"]);
  expect(chooseHair("male", () => 0.99)).toEqual(["Hair_SimpleParted"]);
  expect(chooseHair("male", () => 0)).toEqual(["Hair_Buzzed", "Hair_Beard"]);
});
