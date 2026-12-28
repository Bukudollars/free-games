// Optional local artwork. The Pages build excludes this entire module.
const files = import.meta.glob<string>(
  ["../../models/{Paladin,Imp,Puglin,Wizard,Scout}.glb", "../../../assets/Suzie.glb"],
  { query: "?url", import: "default", eager: true },
);

export function localModel(name: string) {
  return files[`../../models/${name}.glb`] ?? files[`../../../assets/${name}.glb`];
}
