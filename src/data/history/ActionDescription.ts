import type { Action } from '../../gamelogic/entities/actions/Action'
import type { ActionMotion } from '../../gamelogic/entities/actions/ActionMotion'
import type { ActionTarget } from '../../gamelogic/entities/actions/ActionTarget'
import type { Character } from '../../gamelogic/entities/core/Character'
import type { Position } from '../../gamelogic/entities/core/Position'
import { AbilityType } from '../../gamelogic/enums/AbilityType'
import { ActionMotionType } from '../../gamelogic/enums/ActionMotionType'
import { CharacterType } from '../../gamelogic/enums/CharacterType'

/** Ability used by an action (`null`: normal movement). */
export type ActionAbility = 'active' | 'special'

/** What an entry of the history shows (port of CharacterActionView, Android app). */
export type ActionDescription = {
  /** Active character (always shown). */
  readonly source: Character
  /** Ability used (icon shown), `null` for a normal movement. */
  readonly ability: ActionAbility | null
  /** Other character targeted by an active ability. */
  readonly target: Character | null
  /** What the target becomes when the ability transforms it (Shaman: the Frog). */
  readonly transformedInto: Character | null
  /** Cell where the action ends, if it has one. */
  readonly destination: Position | null
}

/**
 * Characters whose every action is their special ability: the movement of the
 * Nemesis (forced reaction), of the Frog and of the Wisp replaces the normal one.
 * The Hermit and the Cub also have a special ability, but their movements are
 * normal ones: their ability only lets them act one after the other.
 */
const SPECIAL_ACTION_CHARACTERS: readonly CharacterType[] = [
  CharacterType.Nemesis,
  CharacterType.Frog,
  CharacterType.Wisp,
]

/** Motions without a destination worth showing. */
const NO_DESTINATION_MOTIONS: readonly ActionMotionType[] = [
  ActionMotionType.Transform,
  ActionMotionType.Untransform,
  ActionMotionType.Swap,
]

/**
 * Same character, compared by id: a transformed character keeps its id.
 * No ability targets its own user, so the id is enough to tell them apart.
 */
function isSource(target: ActionTarget, source: Character): boolean {
  return target.character.id === source.id
}

function hasActiveAbility(character: Character): boolean {
  return CharacterType.getCharacterTypes(character.characterType).includes(AbilityType.Active)
}

/**
 * A normal movement is made of `Move` motions of the character itself, one cell
 * per motion (a path is cut into one motion per step). Anything else comes from
 * an ability: another motion type, another character moved, or several cells
 * covered by a single motion (Rider, Claw Launcher pulling itself).
 *
 * Known limit: a Claw Launcher pulling itself by one cell gives exactly the same
 * action as a normal movement, and is shown as such.
 */
function isAbilityMotion(motion: ActionMotion, source: Character): boolean {
  if (motion.motionType !== ActionMotionType.Move) {
    return true
  }

  return motion.targets.some(
    (target) =>
      !isSource(target, source) ||
      (target.originPos !== null && target.destPos !== null && target.originPos.distanceTo(target.destPos) > 1),
  )
}

function getAbility(action: Action): ActionAbility | null {
  const { srcCharacter, motions } = action

  if (SPECIAL_ACTION_CHARACTERS.includes(srcCharacter.characterType)) {
    return 'special'
  }

  if (hasActiveAbility(srcCharacter) && motions.some((motion) => isAbilityMotion(motion, srcCharacter))) {
    return 'active'
  }

  return null
}

export function describeAction(action: Action): ActionDescription {
  const { motions, srcCharacter } = action

  if (motions.length === 0) {
    throw new Error('No description can be made for an empty action')
  }

  const ability = getAbility(action)

  // The last motion always holds the outcome of the action: the last step of
  // a movement or a jump, the Transform after a possible Untransform (Shaman),
  // the Move after the Teleport (Royal Guard)...
  const motion = motions[motions.length - 1]

  // Only an active ability can target another character. Otherwise, or when the
  // ability only moves its user (Rider, Claw Launcher pulling itself...), the
  // relevant target is the source itself.
  const otherTarget = ability === 'active' ? motion.targets.find((target) => !isSource(target, srcCharacter)) : undefined
  const relevantTarget = otherTarget ?? motion.targets[motion.targets.length - 1]

  // Transform motion: [character before (origin -> null), character after (null -> origin)].
  const transformedInto =
    otherTarget !== undefined && motion.motionType === ActionMotionType.Transform
      ? (motion.targets[1]?.character ?? null)
      : null

  return {
    source: srcCharacter,
    ability,
    target: otherTarget?.character ?? null,
    transformedInto,
    destination: NO_DESTINATION_MOTIONS.includes(motion.motionType) ? null : relevantTarget.destPos,
  }
}
