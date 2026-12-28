import { Backpack, BadgeCheck, Sparkles, Swords, UsersRound, X } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import {
  armorClass,
  attributeNames,
  type Character,
  modifier,
  proficiencyAtLevel,
  savingThrowBonus,
} from "@/lib/hex/character";
import { isRangedAttack, totalAttackPenalty } from "@/lib/hex/combat-calculator";
import type { Rules } from "@/lib/hex/config";
import { protection } from "@/lib/hex/cover";
import { passiveFeats, reactionFeats } from "@/lib/hex/feats";
import { activeLimit } from "@/lib/hex/preparation";
import { equippedForReaction, reactionStatus } from "@/lib/hex/reactions";
import { type SpellId, spellDetail } from "@/lib/hex/spells";
import type { statusDetails } from "@/lib/hex/status-effects";
import { Button } from "./ui/button";

const scores = Object.keys(attributeNames) as (keyof typeof attributeNames)[];
const signed = (value: number) => (value >= 0 ? `+${value}` : String(value));

export function Equipment({ unit, config }: { unit: Character; config: Rules }) {
  const { equipment } = unit;
  const potion = config.equipment.healingPotion;
  return (
    <div className="mt-1 space-y-1">
      {equipment && (
        <>
          <p>
            {equipment.weapon.name} · {equipment.weapon.dice ?? 1}d{equipment.weapon.die}{" "}
            {signed(modifier(unit.attributes[equipment.attribute]))} {equipment.weapon.damageType}
          </p>
          <p>
            {equipment.weaponProficient
              ? `Weapon proficiency +${unit.proficiencyBonus}`
              : "Not proficient"}
          </p>
          {equipment.offHand && (
            <p>
              Off hand · {equipment.offHand.name} ·{" "}
              {equipment.offHandProficient ? "Proficient" : "Not proficient"}
            </p>
          )}
          {equipment.armor ? (
            <p>
              {equipment.armor.name} · AC {equipment.armor.ac}
              {equipment.armor.dexCap !== 0 && " + DEX"}
              {equipment.armor.dexCap ? ` (max +${equipment.armor.dexCap})` : ""}
            </p>
          ) : (
            <p>Unarmored · AC {config.baseAC} + DEX</p>
          )}
          {equipment.shield && (
            <p>
              {equipment.shield.name} · +{equipment.shield.ac} AC
            </p>
          )}
          {equipment.gear.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </>
      )}
      <p>
        {potion.name} × {unit.potionCharges} · 2d{potion.sides}+{potion.bonus} HP
      </p>
    </div>
  );
}

function Resource({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex justify-between gap-1 text-xs font-semibold">
        <span>{label}</span>
        <span>
          {value}/{max}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={`h-full ${color}`} style={{ width: `${(100 * value) / max}%` }} />
      </div>
    </div>
  );
}

function Entry({ name, cost, children }: { name: ReactNode; cost: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 font-semibold">
        {name}
        <span className="text-xs text-muted-foreground">{cost}</span>
      </div>
      <div className="mt-0.5 text-xs leading-5 text-muted-foreground">{children}</div>
    </div>
  );
}

type Prepare = (id: SpellId, checked: boolean) => void;
function SpellChoices({
  unit,
  config: { spells },
  prepare,
}: {
  unit: Character;
  config: Rules;
  prepare: Prepare;
}) {
  const ranks = [...new Set(unit.knownSpellIds.map((key) => spells[key].level))].sort(
    (a, b) => a - b,
  );
  return (
    <>
      {ranks.map((rank) => {
        const count = unit.spellIds.filter((key) => spells[key].level === rank).length;
        const limit = activeLimit(unit, rank);
        return (
          <fieldset key={rank} className="mt-3 min-w-0">
            <legend aria-live="polite" className="mb-2 font-semibold">
              {rank === 0 ? "Cantrips" : `Rank ${rank}`} · {count}/{limit} active
            </legend>
            <div className="grid gap-2">
              {unit.knownSpellIds
                .filter((key) => spells[key].level === rank)
                .map((key) => {
                  const spell = spells[key],
                    checked = unit.spellIds.includes(key);
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2 rounded-lg border p-2 has-checked:border-primary has-checked:bg-primary/10 has-disabled:cursor-default has-focus-visible:ring-2 has-focus-visible:ring-primary"
                    >
                      <input
                        type="checkbox"
                        aria-label={spell.name}
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                        checked={checked}
                        disabled={!checked && count >= limit}
                        onChange={(e) => {
                          prepare(key, e.target.checked);
                        }}
                      />
                      <span className="min-w-0">
                        <strong className="block">{spell.name}</strong>
                        <span className="block text-xs">
                          {spell.ap} AP · {spell.mp} MP · Range {spell.range}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {spellDetail(key, spells, unit)}
                        </span>
                      </span>
                    </label>
                  );
                })}
            </div>
          </fieldset>
        );
      })}
    </>
  );
}
function EffectRow({ helpful, children }: { helpful: boolean; children: ReactNode }) {
  return (
    <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs leading-5">
      <strong className={helpful ? "text-primary" : "text-destructive"}>
        {helpful ? "Buff" : "Debuff"}
      </strong>{" "}
      · {children}
    </p>
  );
}

function Profile({
  prepare,
  weapons,
  effects,
  unit,
  config,
  acting,
  threat,
}: {
  unit: Character;
  config: Rules;
  effects: ReturnType<typeof statusDetails>;
  acting: boolean;
  threat: number;
  prepare?: Prepare;
  weapons?: () => void;
}) {
  const definition = unit.classId && config.classes[unit.classId];
  const nextProficiencyLevel = config.proficiencyIncreases.find((level) => level > unit.level);
  const { penalty, total: basicPenalty } = totalAttackPenalty(unit, "attack", config, threat);
  return (
    <>
      <section className="rounded-xl border bg-card p-3 space-y-3">
        <h4 className="font-semibold">Stats</h4>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-bold">{unit.name}</h3>
          <span className="text-sm text-muted-foreground">
            {definition &&
              (definition.name !== unit.name ? (
                `${definition.name} · `
              ) : (
                <span className="sr-only">Class {definition.name} · </span>
              ))}
            Level {unit.level}
          </span>
          {!unit.hp ? (
            <strong className="text-destructive">Defeated</strong>
          ) : (
            acting && (
              <span className="rounded-full bg-primary/15 px-2 py-1 text-xs font-semibold text-foreground">
                Acting
              </span>
            )
          )}
        </div>
        {unit.reactionFeatIds.length > 0 && (
          <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
            <strong>Reaction · {reactionStatus(unit)}</strong>
          </div>
        )}
        {!prepare && (
          <div className="space-y-1.5">
            <h4 className="font-semibold">Buffs and debuffs</h4>
            {!effects.length && !unit.raisedShieldBonus && !protection(unit) && (
              <p className="text-xs text-muted-foreground">No active effects.</p>
            )}
            {unit.raisedShieldBonus > 0 && (
              <EffectRow helpful>
                Shield raised · +{unit.raisedShieldBonus} AC · Until next turn or shield removal
              </EffectRow>
            )}
            {protection(unit) && (
              <EffectRow helpful>Taking cover · Until next turn or cover breaks</EffectRow>
            )}
            {effects.map((effect) => (
              <EffectRow key={effect.id} helpful={effect.helpful}>
                {effect.text}
              </EffectRow>
            ))}
          </div>
        )}
        <div aria-live="polite" className="grid auto-cols-fr grid-flow-col gap-4">
          <Resource label="HP" value={unit.hp} max={unit.maxHP} color="bg-emerald-500" />
          <Resource label="AP" value={unit.ap} max={unit.maxAP} color="bg-primary" />
          {unit.maxMP > 0 && (
            <Resource label="MP" value={unit.mp} max={unit.maxMP} color="bg-sky-500" />
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 @lg:grid-cols-4">
          {[
            ["AC", armorClass(unit)],
            ["Speed", unit.speed],
            ["Initiative", `${unit.initiative} (${signed(unit.initiativeBonus)})`],
            ["Proficiency", signed(unit.proficiencyBonus)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-1 border-b pb-1">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <dl className="grid grid-cols-3 gap-1.5 @lg:grid-cols-6">
          {scores.map((key) => (
            <div
              key={key}
              className={`rounded-lg border p-1.5 text-center ${unit.primary === key ? "border-primary/60 bg-primary/10" : ""}`}
            >
              <dt className="text-xs font-semibold tracking-wider text-muted-foreground">
                {attributeNames[key]}
              </dt>
              <dd>
                <strong className="text-lg">{unit.attributes[key]}</strong>{" "}
                <span className="text-xs">({signed(modifier(unit.attributes[key]))})</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="grid gap-3 @xl:grid-cols-2 items-start">
        <div className="space-y-3">
          <section className="rounded-xl border bg-card p-3 space-y-1.5">
            <h4 className="flex items-center gap-2 font-semibold">
              <Swords className="size-4 text-primary" />
              Combat
            </h4>
            <Entry
              name={unit.equipment?.weapon.name ?? unit.attackName}
              cost={`${config.attackCost} AP`}
            >
              {signed(unit.attackBonus - basicPenalty)} to hit · {unit.weaponDice}d{unit.weaponDie}{" "}
              {signed(unit.damageBonus)} · Range {unit.range}
            </Entry>
            <p className="text-xs text-muted-foreground">
              {threat > 0 &&
                (unit.attack !== "melee" ||
                  unit.spellIds.some((id) => isRangedAttack(unit, id, config))) && (
                  <>Ranged attacks −{threat} (adjacent hostile) · </>
                )}
              Attacks this turn {unit.attacks} · Penalty {penalty ? signed(-penalty) : 0}
            </p>
            {definition?.flurry && (
              <Entry name="Flurry" cost="Passive">
                Weapon attacks against your hunted prey use penalties of{" "}
                {definition.flurry.map((value) => (value ? signed(-value) : "0")).join(" / ")}.
              </Entry>
            )}
            {unit.equipment?.shield && (
              <Entry name="Raise Shield" cost={`${config.raiseShieldCost} AP`}>
                Raise your shield for +{config.raiseShieldBonus} AC until your next turn.
              </Entry>
            )}
          </section>
          <section aria-label="Proficiencies" className="rounded-xl border bg-card p-3 space-y-2">
            <h4 className="flex items-center gap-2 font-semibold">
              <BadgeCheck className="size-4 text-primary" />
              Proficiencies
              <span className="ml-auto text-primary tabular-nums">
                {signed(unit.proficiencyBonus)}
              </span>
            </h4>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-muted-foreground">Weapons</dt>
              <dd>
                {definition?.weaponProficiencies
                  .map((grant) => {
                    if (grant === "simple") return "Simple";
                    if (grant === "martial") return "Martial";
                    return config.equipment.weapons[grant].name;
                  })
                  .join(", ") || "None"}
              </dd>
              <dt className="text-muted-foreground">Spellcasting</dt>
              <dd>
                {unit.castingAttribute
                  ? `${attributeNames[unit.castingAttribute]} · ${unit.spellcastingProficient ? "Proficient" : "Not proficient"}`
                  : "None"}
              </dd>
              <dt className="text-muted-foreground">Saving throws</dt>
              <dd>
                {unit.saveProficiencies
                  .map((stat) => `${attributeNames[stat]} ${signed(savingThrowBonus(unit, stat))}`)
                  .join(", ") || "None"}
              </dd>
              <dt className="text-muted-foreground">Armor</dt>
              <dd className="capitalize">{definition?.armorProficiencies.join(", ") || "None"}</dd>
              <dt className="text-muted-foreground">Shields</dt>
              <dd>{definition?.shieldProficient ? "Proficient" : "Not proficient"}</dd>
            </dl>
            {nextProficiencyLevel !== undefined && (
              <p className="text-xs text-muted-foreground">
                Proficiency increases to {signed(proficiencyAtLevel(nextProficiencyLevel, config))}{" "}
                at level {nextProficiencyLevel}.
              </p>
            )}
          </section>
          <section className="rounded-xl border bg-card p-3 space-y-1.5">
            <h4 className="font-semibold">Feats</h4>
            {!unit.featIds.length &&
              !unit.reactionFeatIds.length &&
              !unit.hasArchery &&
              !unit.hasDueling &&
              !unit.secondWind && (
                <p className="text-xs text-muted-foreground">No feats learned.</p>
              )}
            {unit.secondWind && (
              <Entry
                name={unit.secondWind.name}
                cost={`${unit.secondWind.ap} AP · ${unit.secondWindCharges}/${unit.secondWind.charges}`}
              >
                Restore 1d{unit.secondWind.die} + {unit.level} HP. Recharges on a short or long
                rest.
              </Entry>
            )}
            {unit.hasArchery && (
              <Entry
                name={passiveFeats.archery.name}
                cost={unit.archeryBonus ? "Passive · Active" : "Passive · Inactive"}
              >
                +{passiveFeats.archery.accuracyBonus} to hit with ranged weapons.
              </Entry>
            )}
            {unit.hasDueling && (
              <Entry
                name={passiveFeats.dueling.name}
                cost={unit.duelingActive ? "Passive · Active" : "Passive · Inactive"}
              >
                +{passiveFeats.dueling.damageBonus} damage with a one-handed melee weapon and no
                second weapon. Shields allowed.
              </Entry>
            )}
            {unit.reactionFeatIds.map((id) => (
              <Entry
                key={id}
                name={reactionFeats[id]}
                cost={equippedForReaction(unit, id) ? "Reaction" : "Reaction · Unequipped"}
              >
                {id === "shieldBlock"
                  ? `Reduce incoming physical damage by 1d${config.shieldBlockDie} + ${unit.proficiencyBonus}. Requires a shield.`
                  : "Make a melee attack before an adjacent enemy moves out of reach."}
              </Entry>
            ))}
            {unit.featIds.map((id) => {
              const feat = config.feats[id];
              if (id === "huntedShot")
                return (
                  <Entry key={id} name={feat.name} cost={`Feat · ${feat.ap} AP`}>
                    Two ranged attacks against your hunted prey, once per turn. Apply the multiple
                    attack penalty to each shot.
                    {unit.huntedShotUsed && " Used this turn."}
                  </Entry>
                );
              if (feat.weapon !== unit.attack)
                return (
                  <Entry key={id} name={feat.name} cost={`${feat.ap} AP`}>
                    Requires a {feat.weapon === "shot" ? "ranged" : "melee"} weapon.
                  </Entry>
                );
              return (
                <Entry key={id} name={feat.name} cost={`Feat · ${feat.ap} AP`}>
                  {signed(unit.attackBonus + feat.accuracyBonus - basicPenalty)} to hit ·{" "}
                  {unit.weaponDice + feat.extraWeaponDice}d{unit.weaponDie} + {unit.damageBonus} ·
                  Range {unit.range}
                  {feat.ignoresPartialCover && " · Ignores partial cover"}
                  {feat.attackSteps > 1 && ` · Counts as ${feat.attackSteps} attacks`}
                </Entry>
              );
            })}
          </section>
          <section className="rounded-xl border bg-card p-3 space-y-2">
            <h4 className="flex items-center gap-2 font-semibold">
              <Backpack className="size-4 text-primary" />
              Equipment
            </h4>
            <div className="text-xs leading-5 text-muted-foreground">
              <Equipment unit={unit} config={config} />
            </div>
            {definition?.equipment.secondary && (
              <Button variant="outline" size="sm" disabled={!weapons} onClick={weapons}>
                Weapon sets · {prepare ? "Free" : `${config.switchCost} AP`}
              </Button>
            )}
          </section>
        </div>
        <section className="rounded-xl border bg-card p-3 space-y-1.5">
          <h4 className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-4 text-primary" />
            Spells
          </h4>
          {unit.spellAttackBonus !== undefined && (
            <p className="text-xs text-muted-foreground">
              Spell attack {signed(unit.spellAttackBonus - penalty - threat)} · Save DC{" "}
              {unit.spellSaveDC}
            </p>
          )}
          {definition?.channelDivinityCharges !== undefined && (
            <p className="text-xs">
              Channel Divinity {unit.channelDivinityCharges}/{definition.channelDivinityCharges}
            </p>
          )}
          {!unit.knownSpellIds.length ? (
            <p className="text-xs text-muted-foreground">No spells learned.</p>
          ) : prepare ? (
            <>
              <p className="text-xs text-muted-foreground">
                Choose active spells for the next battle. Uncheck a spell to free a slot.
              </p>
              <SpellChoices unit={unit} config={config} prepare={prepare} />
            </>
          ) : (
            [...unit.spellIds, ...unit.knownSpellIds.filter((id) => !unit.spellIds.includes(id))]
              .sort((a, b) => config.spells[a].level - config.spells[b].level)
              .map((id) => {
                const spell = config.spells[id];
                const active = unit.spellIds.includes(id);
                return (
                  <Entry
                    key={id}
                    name={
                      <span className={active ? "text-foreground" : "text-muted-foreground"}>
                        {spell.name} · {active ? "Active" : "Inactive"}
                      </span>
                    }
                    cost={`${spell.ap} AP · ${spell.mp} MP`}
                  >
                    {spell.level === 0 ? "Cantrip" : `Level ${spell.level}`} · Range {spell.range} ·
                    {spellDetail(id, config.spells, unit)}
                  </Entry>
                );
              })
          )}
        </section>
      </div>
    </>
  );
}

interface SheetProps {
  effects: ReturnType<typeof statusDetails>;
  party: Character[];
  selected: Character;
  threat: number;
  prepare?: Prepare;
  weapons?: () => void;
  actingId?: number;
  config: Rules;
  portrait: (unit: Character, size: string) => ReactNode;
  select: (instanceKey: string) => void;
}

export function PartyPanel({
  effects,
  party,
  selected,
  threat,
  actingId,
  config,
  portrait,
  select,
  weapons,
  prepare,
}: SheetProps) {
  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      <div className="border-b px-3 py-2">
        <fieldset className="grid grid-cols-4 gap-1 sm:gap-2">
          <legend className="sr-only">Inspect a party member</legend>
          {party.map((member) => (
            <Button
              key={member.id}
              aria-pressed={member.id === selected.id}
              variant={member.id === selected.id ? "default" : "outline"}
              className="h-auto flex-col gap-1 px-0 py-1.5 text-xs @md:flex-row @md:gap-2 @md:text-sm"
              onClick={() => select(member.instanceKey)}
            >
              {portrait(member, "size-9 @md:size-11")}
              {member.name}
            </Button>
          ))}
        </fieldset>
      </div>
      <section
        data-party-content=""
        key={selected.id}
        aria-label={`${selected.name} character sheet`}
        className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-3 text-sm tabular-nums outline-offset-[-3px] sm:space-y-4 sm:p-5"
      >
        <Profile
          weapons={weapons}
          prepare={prepare}
          effects={effects}
          threat={threat}
          unit={selected}
          config={config}
          acting={selected.id === actingId}
        />
      </section>
    </div>
  );
}
export function CharacterSheet({ close, ...props }: SheetProps & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const sheet = ref.current;
    if (!sheet) return;
    sheet.showModal();
    return () => sheet.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Party details"
      data-testid="hex-character-sheet"
      closedby="any"
      onKeyDown={(e) => {
        // Keep Escape local even when the board has a pending action.
        e.stopPropagation();
        const body = ref.current?.querySelector("[data-party-content]");
        if (body && (e.key === "PageDown" || e.key === "PageUp")) {
          e.preventDefault();
          body.scrollBy({ top: body.clientHeight * 0.85 * (e.key === "PageDown" ? 1 : -1) });
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      className="m-auto w-[min(96vw,42rem)] max-h-none max-w-none overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="shrink-0 space-y-2 border-b px-3 py-2 sm:px-5 sm:py-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <UsersRound className="size-5 text-primary" />
              Party details
            </h2>
            <Button variant="ghost" size="icon" aria-label="Close party details" onClick={close}>
              <X />
            </Button>
          </div>
        </div>
        <PartyPanel {...props} />
      </div>
    </dialog>
  );
}
