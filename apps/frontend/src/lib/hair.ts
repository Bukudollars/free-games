const styles = {
  male: ["Hair_Buzzed", "Hair_SimpleParted"],
  female: ["Hair_Long", "Hair_Buns"],
};
export function chooseHair(body: keyof typeof styles, random = Math.random) {
  const options = styles[body];
  const selected = [options[Math.floor(random() * options.length)]];
  if (body === "male" && random() < 0.5) selected.push("Hair_Beard");
  return selected;
}
