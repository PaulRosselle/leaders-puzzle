import type { Action } from '../../gamelogic/entities/actions/Action'
import type { ActionMotion } from '../../gamelogic/entities/actions/ActionMotion'
import type { ActionTarget } from '../../gamelogic/entities/actions/ActionTarget'
import type { Character } from '../../gamelogic/entities/core/Character'
import type { Position } from '../../gamelogic/entities/core/Position'
import { ActionMotionType } from '../../gamelogic/enums/ActionMotionType'

/** What an entry of the history shows (port of CharacterActionView, Android app). */
export type ActionDescription = {
  /** Active character (always shown). */
  readonly source: Character
  /** Active ability (icon shown) or normal movement. */
  readonly isAbility: boolean
  /** Other character targeted by the ability (abilities only). */
  readonly target: Character | null
  /** Cell where the action ends, if it has one. */
  readonly destination: Position | null
}

/** Motions whose relevant target is the last one (the first one otherwise). */
const LAST_TARGET_MOTIONS: readonly ActionMotionType[] = [
  ActionMotionType.Move,
  ActionMotionType.Add,
  ActionMotionType.Remove,
  ActionMotionType.Push,
  ActionMotionType.Swap,
  ActionMotionType.Fly,
  ActionMotionType.Jump,
  ActionMotionType.Teleport,
]

/** Motions made in a single interaction: they describe the ability on their own. */
const SINGLE_INTERACTION_MOTIONS: readonly ActionMotionType[] = [
  ActionMotionType.Move,
  ActionMotionType.Transform,
  ActionMotionType.Untransform,
  ActionMotionType.Add,
  ActionMotionType.Remove,
  ActionMotionType.Push,
  ActionMotionType.Swap,
  ActionMotionType.Fly,
]

/** Motions without a destination worth showing. */
const NO_DESTINATION_MOTIONS: readonly ActionMotionType[] = [
  ActionMotionType.Remove,
  ActionMotionType.Transform,
  ActionMotionType.Swap,
]

/**
 * Same character: a transformed character keeps its id but changes of type,
 * it then counts as another character (as with the references in Java).
 */
function isSameCharacter(a: Character, b: Character): boolean {
  return a.id === b.id && a.characterType === b.characterType && a.team === b.team
}

function getMotionTarget(motion: ActionMotion): ActionTarget {
  const { targets } = motion
  return LAST_TARGET_MOTIONS.includes(motion.motionType) ? targets[targets.length - 1] : targets[0]
}

/** Only simple moves of the active character itself. */
function isNormalMovement(action: Action): boolean {
  return action.motions.every(
    (motion) =>
      motion.motionType === ActionMotionType.Move &&
      motion.targets.length === 1 &&
      isSameCharacter(motion.targets[0].character, action.srcCharacter),
  )
}

export function describeAction(action: Action): ActionDescription {
  const { motions, srcCharacter } = action

  if (motions.length === 0) {
    throw new Error('No description can be made for an empty action')
  }

  if (isNormalMovement(action)) {
    return {
      source: srcCharacter,
      isAbility: false,
      target: null,
      destination: getMotionTarget(motions[0]).destPos,
    }
  }

  let motion = motions[0]
  if (!SINGLE_INTERACTION_MOTIONS.includes(motion.motionType)) {
    motion = motions[motions.length - 1]
  }

  const abilityTarget = getMotionTarget(motion)

  return {
    source: srcCharacter,
    isAbility: true,
    target: isSameCharacter(abilityTarget.character, srcCharacter) ? null : abilityTarget.character,
    destination: NO_DESTINATION_MOTIONS.includes(motion.motionType) ? null : abilityTarget.destPos,
  }
}
