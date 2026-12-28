import { Backpack, Sparkles, Swords, UsersRound, X } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { armorClass, attributeNames, type Character, modifier } from "@/lib/hex/character";
import { isRangedAttack, totalAttackPenalty } from "@/lib/hex/combat-calculator";
import type { Rules } from "@/lib/hex/config";
import { protection } from "@/lib/hex/cover";
import { equippedForReaction, reactionStatus, reactions } from "@/lib/hex/reactions";
import { spellDetail } from "@/lib/hex/spells";
import { statusDetails } from "@/lib/hex/status-effects";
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
          {equipment.offHand && <p>Off hand · {equipment.offHand.name}</p>}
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

function Entry({ name, cost, children }: { name: string; cost: string; children: ReactNode }) {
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

function Profile({
  party,
  unit,
  config,
  acting,
  threat,
}: {
  unit: Character;
  config: Rules;
  party: Character[];
  acting: boolean;
  threat: number;
}) {
  const definition = unit.classId && config.classes[unit.classId];
  const { penalty, total: basicPenalty } = totalAttackPenalty(unit, "attack", config, threat);
  return (
    <>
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
        {unit.raisedShieldBonus > 0 && <span>Shield raised (+{unit.raisedShieldBonus} AC)</span>}
        {protection(unit) && <span>Taking cover</span>}
      </div>
      {unit.reactionIds.length > 0 && (
        <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
          <strong>Reaction · {reactionStatus(unit)}</strong>
          <div className="text-xs text-muted-foreground">
            {unit.reactionIds
              .map((id) => reactions[id] + (equippedForReaction(unit, id) ? "" : " (unequipped)"))
              .join(" · ")}
          </div>
        </div>
      )}
      {statusDetails(unit, config, party).map((e) => (
        <div key={e.id} className="rounded border bg-muted p-2 text-xs">
          {e.text}
        </div>
      ))}
      <div aria-live="polite" className="grid auto-cols-fr grid-flow-col gap-4">
        <Resource label="HP" value={unit.hp} max={unit.maxHP} color="bg-emerald-500" />
        <Resource label="AP" value={unit.ap} max={unit.maxAP} color="bg-primary" />
        {unit.maxMP > 0 && (
          <Resource label="MP" value={unit.mp} max={unit.maxMP} color="bg-sky-500" />
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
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
      <dl className="grid grid-cols-3 gap-1.5 min-[480px]:grid-cols-6">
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
      <div className={unit.spellIds.length ? "grid gap-4 sm:grid-cols-2" : ""}>
        <div className={unit.spellIds.length ? "space-y-3" : "grid gap-4 sm:grid-cols-2"}>
          <section className="space-y-1.5">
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
            {unit.secondWind && (
              <Entry
                name="Second Wind"
                cost={`${unit.secondWind.ap} AP · ${unit.secondWindCharges}/${unit.secondWind.charges}`}
              >
                Restore 1d{unit.secondWind.die} + {unit.level} HP. Recharges on a short or long
                rest.
              </Entry>
            )}
            {unit.equipment?.shield && (
              <Entry name="Raise Shield" cost={`${config.raiseShieldCost} AP`}>
                Raise {unit.equipment.shield.name} for +{config.raiseShieldBonus} AC until your next
                turn.
              </Entry>
            )}
            {unit.featIds
              .filter((id) => config.feats[id].weapon === unit.attack)
              .map((id) => {
                const feat = config.feats[id];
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
          <section>
            <h4 className="flex items-center gap-2 font-semibold">
              <Backpack className="size-4 text-primary" />
              Equipment
            </h4>
            <div className="text-xs leading-5 text-muted-foreground">
              <Equipment unit={unit} config={config} />
            </div>
          </section>
        </div>
        {unit.spellIds.length > 0 && (
          <section className="space-y-1.5">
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
            {unit.knownSpellIds.map((id) => {
              const spell = config.spells[id];
              return (
                <Entry
                  key={id}
                  name={unit.spellIds.includes(id) ? spell.name : `${spell.name} · Inactive`}
                  cost={`${spell.ap} AP · ${spell.mp} MP`}
                >
                  {spell.level === 0 ? "Cantrip" : `Level ${spell.level}`} · Range {spell.range} ·
                  {spellDetail(id, config.spells, unit)}
                </Entry>
              );
            })}
          </section>
        )}
      </div>
    </>
  );
}

interface SheetProps {
  party: Character[];
  selected: Character;
  threat: number;
  actingId?: number;
  config: Rules;
  portrait: (unit: Character, size: string) => ReactNode;
  select: (instanceKey: string) => void;
  close: () => void;
}

export function CharacterSheet({
  party,
  selected,
  threat,
  actingId,
  config,
  portrait,
  select,
  close,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLElement>(null);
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
        const body = content.current;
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
          <fieldset className="grid grid-cols-4 gap-1 sm:gap-2">
            <legend className="sr-only">Inspect a party member</legend>
            {party.map((member) => (
              <Button
                key={member.id}
                aria-pressed={member.id === selected.id}
                variant={member.id === selected.id ? "default" : "outline"}
                className="h-auto flex-col gap-1 px-0 py-1.5 text-xs sm:flex-row sm:gap-2 sm:text-sm"
                onClick={() => select(member.instanceKey)}
              >
                {portrait(member, "size-7 sm:size-9")}
                {member.name}
              </Button>
            ))}
          </fieldset>
        </div>
        <section
          ref={content}
          key={selected.id}
          aria-label={`${selected.name} character sheet`}
          className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-3 text-sm tabular-nums outline-offset-[-3px] sm:space-y-4 sm:p-5"
        >
          <Profile
            party={party}
            threat={threat}
            unit={selected}
            config={config}
            acting={selected.id === actingId}
          />
        </section>
      </div>
    </dialog>
  );
}
