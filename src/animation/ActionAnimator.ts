import type { ActionMotion } from '../gamelogic/entities/actions/ActionMotion'
import type { ActionTarget } from '../gamelogic/entities/actions/ActionTarget'
import type { Position } from '../gamelogic/entities/core/Position'
import { ActionMotionType } from '../gamelogic/enums/ActionMotionType'
import { accelerate, accelerateDecelerate, decelerate, hermite, toCssEasing, type Easing } from './Easings'

// ================================================================ Timings
//
// All durations are in ms at speed x1 (they are multiplied by speedMultiplier).
// Reference: a 1 cell move lasts 240 ms, close to the piece animations of
// chess interfaces. A move should feel like the immediate answer to a click.
//
// Travels (Move, Swap, Jump, Fly) last the same time up to TRAVEL_FREE_DISTANCE
// cells. Beyond, they get slightly longer (TRAVEL_MAX_EXTRA at most, reached at
// TRAVEL_FULL_DISTANCE): the extra time grows fast just after the free
// distance then flattens, so long travels keep some amplitude without
// slowing the game down. The distance is the euclidean one, in cells
// (1 = two adjacent cells).

type TravelTiming = {
  /** Duration of a travel up to TRAVEL_FREE_DISTANCE cells. */
  readonly base: number
}

type ChainTiming = {
  /**
   * Speed at the junction of two chained segments (normalized: 1 = average
   * speed of a segment). It is reduced when the path turns. Below 1, the
   * piece slows down on landing then bounces again.
   */
  readonly junctionVelocity: number
  /** Duration of a chained segment, relative to the same segment played alone. */
  readonly segmentFactor: number
}

const MOVE_TIMING: TravelTiming = { base: 300 }
/** A single jump lasts as long as a move. */
const JUMP_TIMING: TravelTiming = { base: 300 }
/** A flight lasts a bit longer, so that its arc can be read. */
const FLY_TIMING: TravelTiming = { base: 300 }

const TRAVEL_FREE_DISTANCE = 2
const TRAVEL_FULL_DISTANCE = 6
const TRAVEL_MAX_EXTRA = 0.33

/**
 * Only jumps are chained (Acrobat). Chained moves (Leader with a Vizier,
 * Nemesis) are not: each step stops on its cell, which marks the path
 * chosen by the player.
 */
const JUMP_CHAIN: ChainTiming = { junctionVelocity: 0.8, segmentFactor: 0.85 }

const DURATION_ADD = 200
const DURATION_REMOVE = 200

/** Teleport: fade out, invisible gap, fade in. */
const TELEPORT_OUT_DURATION = 150
const TELEPORT_GAP_DURATION = 60
const TELEPORT_IN_DURATION = 180
/**
 * When a Teleport is followed by a travel of the same piece (Royal Guard),
 * the travel starts once this ratio of the fade in is played: the piece
 * reappears while already gliding.
 */
const TELEPORT_TRAVEL_OVERLAP = 0.5

const DURATION_TRANSFORM = 520

/**
 * Push: the pushing piece pulls back (wind-up), then strikes and ends on the
 * cell of the pushed piece, passing over it; the pushed piece is ejected
 * once the pushing one has arrived.
 */
const PUSH_WINDUP_DURATION = 60
const PUSH_STRIKE_DURATION = 200
const PUSHED_DURATION = 170
/** How far (ratio of the push distance) the pushing piece pulls back before striking. */
const PUSH_WINDUP_RATIO = 0.08
/** Strength of the strike easing (accelerate): the piece arrives at full speed. */
const PUSH_STRIKE_FACTOR = 1.5

// ================================================================ Geometry

/**
 * Height of the arc of a flight of FLY_ARC_REFERENCE_DISTANCE cells. Android
 * uses 50 px; here it is expressed as a ratio of the cell size so that it
 * scales with the board (50 and 97 are in source image units: 97 is the cell
 * diameter, see --cell_size in Board.css). It grows with sqrt(distance): a
 * 1 cell hop stays low, a flight over the whole board goes higher.
 */
const FLY_ARC_HEIGHT_RATIO = 50 / 97
const FLY_ARC_REFERENCE_DISTANCE = 3

/**
 * Height of the arc of a jump of JUMP_ARC_REFERENCE_DISTANCE cells, as a ratio
 * of the cell size. Lower than a flight: a jump is a short, quick hop. It also
 * grows with sqrt(distance).
 */
const JUMP_ARC_HEIGHT_RATIO = 0.3
const JUMP_ARC_REFERENCE_DISTANCE = 2

/**
 * Horizontal speed of a jump at take-off and landing (normalized: 1 = average
 * speed). Close to 1: like a thrown object, a jumping piece crosses the board
 * at an almost constant speed, which tells a jump apart from a move (which
 * accelerates then slows down).
 */
const JUMP_GROUND_VELOCITY = 0.8

/** Scale of a jumping or flying piece at the top of its arc: it comes closer to the eye. */
const LIFT_SCALE_PEAK = 1.22

/**
 * Ground shadow of a jumping or flying piece (see .character-piece__ground-shadow):
 * it stays on the board while the piece goes up. With the height (ratios per
 * cell size of height):
 *  - it drifts down-right, away from the light (which comes from the top-left,
 *    like the shadow of the pieces at rest): this drift is what makes the
 *    shadow visible, the piece growing in the air would hide it otherwise;
 *  - it shrinks and fades slightly, down to the given minimums.
 */
const GROUND_SHADOW_DRIFT = 0.4
const GROUND_SHADOW_SHRINK = 0.25
const GROUND_SHADOW_MIN_SCALE = 0.75
const GROUND_SHADOW_FADE = 0.4
const GROUND_SHADOW_MIN_OPACITY = 0.6
/** Offset of the shadow of a piece at rest, as a ratio of the cell size (see CharacterPiece.css). */
const PIECE_SHADOW_OFFSET = 0.02
/**
 * Part of the motion (at each end) over which the shadow of the piece itself
 * gives way to the ground shadow, and back. Both look alike at rest.
 */
const GROUND_SHADOW_HANDOVER = 0.15

/** Number of keyframes used to approximate the parabolic arc of a jump or a flight. */
const LIFT_SAMPLES = 20

// ================================================================ Sequence

/**
 * The motions of a feedback, and the index of the one being animated.
 * Knowing its neighbours lets a motion chain smoothly with them.
 */
export type MotionSequence = {
  readonly motions: readonly ActionMotion[]
  readonly index: number
}

type MotionContext = {
  readonly previous: ActionMotion | null
  readonly next: ActionMotion | null
  /**
   * Lets the next motion of the sequence start before this one is over.
   * The rest of this motion keeps playing; the sequence ends when all are done.
   */
  readonly release: () => void
}

/**
 * Plays the animation of one action motion on the board.
 *
 * The animator receives a `commit` function which makes React render the
 * state AFTER the motion. Each animation decides when to call it:
 *  - before animating, when the pieces are already in their final place
 *    (Add, Move, Jump, Fly): the animation only plays the way from the old
 *    state to the new one;
 *  - after animating, when pieces must stay on screen until the end of
 *    their animation (Remove);
 *  - in the middle of the animation (Teleport: the pieces are moved while invisible).
 *
 * Motions of a same feedback are played one after the other, but they are
 * linked when possible:
 *  - chained jumps of a same piece (Acrobat) keep some speed at the
 *    junction instead of stopping (chained moves do stop on each cell);
 *  - some motions release the next one before their end (Teleport then Move
 *    of the Royal Guard, Untransform then Transform of the Shaman).
 *
 * The animator never hides the highlight of a piece: a piece keeps it while
 * it moves, unless the action makes it unplayable (decided by useBoardView,
 * faded out by CharacterPiece). When a piece disappears or appears (Teleport,
 * Add, Remove), its highlight, badge and shine follow it.
 */
export class ActionAnimator {
  private speedMultiplier: number

  /** Animations released early in the current sequence, still playing. */
  private tails: Promise<void>[] = []

  /**
   * @param speedMultiplier Equivalent of AnimationSpeed.getMultiplier() (1 = normal,
   *        0 = animations off: see getAnimationDurationMultiplier).
   */
  public constructor(speedMultiplier = 1) {
    this.speedMultiplier = speedMultiplier
  }

  public setSpeedMultiplier(speedMultiplier: number): void {
    this.speedMultiplier = speedMultiplier
  }

  /**
   * Plays a motion. Resolved when the next motion of the sequence can start
   * (for the last one: when everything is over).
   *
   * @param sequence The motions of the feedback; without it the motion is played alone.
   */
  public async animateMotion(motion: ActionMotion, commit: () => void, sequence?: MotionSequence): Promise<void> {
    if (motion.targets.length === 0) {
      throw new Error('Invalid motion : missing target')
    }

    const motions = sequence?.motions ?? [motion]
    const index = sequence?.index ?? 0
    if (index === 0) {
      this.tails = []
    }

    // Animations off: the pieces go straight to their final state. The tails
    // (animations released early, if the setting changed during the sequence)
    // are still awaited at its end.
    if (this.isDisabled()) {
      commit()
      if (index === motions.length - 1) {
        await this.awaitTails()
      }
      return
    }

    let releasedEarly = false
    let resolveRelease: () => void = () => {}
    const released = new Promise<void>((resolve) => {
      resolveRelease = resolve
    })

    const context: MotionContext = {
      previous: motions[index - 1] ?? null,
      next: motions[index + 1] ?? null,
      release: () => {
        releasedEarly = true
        resolveRelease()
      },
    }

    const done = this.dispatch(motion, commit, context)
    await Promise.race([released, done])

    if (releasedEarly) {
      this.tails.push(done.catch((error: unknown) => console.error('Animation error', error)))
    } else {
      await done // Already settled: only rethrows an error.
    }

    if (context.next === null) {
      await this.awaitTails()
    }
  }

  /** Waits for the animations released early in the current sequence. */
  private async awaitTails(): Promise<void> {
    const tails = this.tails
    this.tails = []
    await Promise.all(tails)
  }

  /** The animation speed setting turns the animations off (multiplier 0). */
  private isDisabled(): boolean {
    return this.speedMultiplier === 0
  }

  private async dispatch(motion: ActionMotion, commit: () => void, context: MotionContext): Promise<void> {
    switch (motion.motionType) {
      case ActionMotionType.Add:
        await this.animateAddCharacter(motion.targets, commit)
        break
      case ActionMotionType.Move:
      case ActionMotionType.Swap:
        await this.animateTravelMotion(motion, commit, context, MOVE_TIMING, null)
        break
      case ActionMotionType.Jump:
        await this.animateTravelMotion(motion, commit, context, JUMP_TIMING, JUMP_CHAIN, createJumpEffect, JUMP_GROUND_VELOCITY)
        break
      case ActionMotionType.Fly:
        await this.animateTravelMotion(motion, commit, context, FLY_TIMING, null, createFlyEffect)
        break
      case ActionMotionType.Teleport:
        await this.animateTeleportCharacter(motion, commit, context)
        break
      case ActionMotionType.Push:
        await this.animatePushCharacter(motion.targets, commit)
        break
      case ActionMotionType.Transform:
      case ActionMotionType.Untransform:
        await this.animateTransformCharacter(motion, commit, context)
        break
      case ActionMotionType.Remove:
        await this.animateRemoveCharacter(motion.targets, commit)
        break
      default:
        // Unknown motion: the pieces simply appear in their final state.
        console.warn(`Motion animation not handled: ${ActionMotionType[motion.motionType]}`)
    }
  }

  // ---------------------------------------------------------------- Add

  private async animateAddCharacter(targets: readonly ActionTarget[], commit: () => void): Promise<void> {
    // The new pieces are rendered right now, fully visible, then immediately
    // animated from invisible (same task, so the browser never paints the
    // fully visible state).
    commit()

    const fadeIns = targets.flatMap((target) => this.startFadeIn(target.character.id, DURATION_ADD))
    await Promise.all(fadeIns.map((animation) => animation.finished))
  }

  // ---------------------------------------------------------------- Remove

  private async animateRemoveCharacter(targets: readonly ActionTarget[], commit: () => void): Promise<void> {
    // The pieces are still on screen: fade them out first...
    const fadeOuts = targets.flatMap((target) => this.startFadeOut(target.character.id, DURATION_REMOVE))
    await Promise.all(fadeOuts.map((animation) => animation.finished))

    // ...then remove them (equivalent of releaseCharacterDisplay).
    commit()
  }

  // ---------------------------------------------------------------- Teleport

  private async animateTeleportCharacter(
    motion: ActionMotion,
    commit: () => void,
    context: MotionContext,
  ): Promise<void> {
    const targets = motion.targets

    // 1. Fade out the pieces at their origin positions (ease in: they get sucked in).
    const fadeOuts = targets.flatMap((target) =>
      this.startFadeOut(target.character.id, TELEPORT_OUT_DURATION, toCssEasing(accelerate(1))),
    )
    await Promise.all(fadeOuts.map((animation) => animation.finished))

    // 2. Move the pieces to their destinations. They are still invisible: the
    //    fade out holds its last frame (fill: 'forwards') during the re-render.
    commit()

    // 3. Fade in at the destinations after a short gap (ease out: they pop out
    //    then settle). The fade in holds its first frame during the gap
    //    (fill: 'backwards'), so the fade outs can be cancelled right away
    //    without the pieces flashing.
    const fadeIns = targets.flatMap((target) =>
      this.startFadeIn(target.character.id, TELEPORT_IN_DURATION, TELEPORT_GAP_DURATION, toCssEasing(decelerate(1))),
    )
    for (const animation of fadeOuts) {
      animation.cancel()
    }

    // The next motion may start before the pieces are fully visible.
    const next = context.next
    if (next !== null) {
      if (!sharesCharacter(motion, next)) {
        context.release()
      } else if (isTravelOf(next, motion)) {
        const overlapDelay = TELEPORT_GAP_DURATION + TELEPORT_IN_DURATION * TELEPORT_TRAVEL_OVERLAP
        void wait(this.getAnimationDuration(overlapDelay)).then(context.release)
      }
    }

    await Promise.all(fadeIns.map((animation) => animation.finished))
  }

  // ---------------------------------------------------------------- Push

  /**
   * The pushing piece pulls back, then strikes: it accelerates over the pushed
   * piece and arrives on its cell at full speed (drawn above it). The pushed
   * piece is then ejected, as if it received all the energy of the strike.
   */
  private async animatePushCharacter(targets: readonly ActionTarget[], commit: () => void): Promise<void> {
    if (targets.length !== 2) {
      throw new Error('Invalid push motion : expected exactly 2 targets')
    }
    const [pushingTarget, pushedTarget] = targets
    const pushing = requirePositions(pushingTarget, 'pushing')
    const pushed = requirePositions(pushedTarget, 'pushed')

    // Both pieces are rendered at their destination, then animated from their origin.
    commit()

    const pushingElement = findPieceElement(pushingTarget.character.id)
    const pushedElement = findPieceElement(pushedTarget.character.id)
    if (pushingElement === null || pushedElement === null) {
      return
    }

    // The pushing piece is drawn above the pushed one.
    const restorePushed = this.setupForMovement(pushedElement, 1)
    const restorePushing = this.setupForMovement(pushingElement, 2)

    const windupDuration = this.getAnimationDuration(PUSH_WINDUP_DURATION)
    const strikeDuration = this.getAnimationDuration(PUSH_STRIKE_DURATION)
    const pushingDuration = windupDuration + strikeDuration

    try {
      // PUSHING ANIMATION: one animation, one easing per phase (the easing of
      // a keyframe applies until the next keyframe). The wind-up starts from
      // the origin and ends at rest, where the strike starts: no jump, no
      // speed discontinuity.
      const push = pushingElement.animate(
        [
          { offset: 0, ...axialAt(pushing.origin, pushing.dest, 0), easing: toCssEasing(decelerate(1)) },
          {
            offset: windupDuration / pushingDuration,
            ...axialAt(pushing.origin, pushing.dest, -PUSH_WINDUP_RATIO),
            easing: toCssEasing(accelerate(PUSH_STRIKE_FACTOR)),
          },
          { offset: 1, ...axialAt(pushing.origin, pushing.dest, 1) },
        ],
        { duration: pushingDuration },
      )

      // PUSHED ANIMATION: starts once the pushing piece has arrived.
      // `fill: 'backwards'` keeps the piece at its origin until then.
      const pushedMove = pushedElement.animate(travelKeyframes(pushed.origin, pushed.dest), {
        duration: this.getAnimationDuration(PUSHED_DURATION),
        delay: pushingDuration,
        easing: toCssEasing(decelerate(1)),
        fill: 'backwards',
      })

      await Promise.all([push.finished, pushedMove.finished])
    } finally {
      restorePushed()
      restorePushing()
    }
  }

  // ---------------------------------------------------------------- Transform

  private async animateTransformCharacter(
    motion: ActionMotion,
    commit: () => void,
    context: MotionContext,
  ): Promise<void> {
    if (motion.targets.length !== 2) {
      throw new Error('Invalid transform motion : expected exactly 2 targets')
    }
    // First target = the character before, second target = the character after.
    const [source, destination] = motion.targets

    const duration = this.getAnimationDuration(DURATION_TRANSFORM)
    const transformOutDuration = Math.floor(duration / 2)
    const transformInDuration = duration - transformOutDuration

    let restoreOut: () => void = () => {}
    let restoreIn: () => void = () => {}

    try {
      // TRANSFORM OUT: the current character, still on screen. Its badge
      // (Untransform: the frog shows the character it comes from) goes away
      // with it. The highlight, if any, stays around the piece.
      let transformOut: Animation[] = []
      const oldElement = findPieceElement(source.character.id)
      const oldContent = findPieceContent(source.character.id)

      if (oldElement !== null && oldContent !== null) {
        restoreOut = this.setupForMovement(oldElement)

        const outOptions: KeyframeAnimationOptions = {
          duration: transformOutDuration,
          easing: toCssEasing(accelerateDecelerate),
          // Stays invisible until the character is replaced.
          fill: 'forwards',
        }
        transformOut = [oldContent, findPieceBadge(source.character.id)]
          .filter((layer) => layer !== null)
          .map((layer) => layer.animate(TRANSFORM_OUT_KEYFRAMES, outOptions))
        await Promise.all(transformOut.map((animation) => animation.finished))
      }

      // The change of character happens between the two phases. The piece of
      // the old character is replaced by the piece of the new one (or, if both
      // have the same id, the same piece is updated).
      commit()

      // TRANSFORM IN: the new character, with its badge (Transform: the frog
      // shows the character it comes from), both at the same time. They hold
      // their first frame (invisible) from their creation (fill: 'backwards'),
      // so the transform out can be cancelled right away without flashing.
      const newElement = findPieceElement(destination.character.id)
      const newContent = findPieceContent(destination.character.id)

      if (newElement !== null && newContent !== null) {
        restoreIn = this.setupForMovement(newElement)

        const inOptions: KeyframeAnimationOptions = {
          duration: transformInDuration,
          easing: toCssEasing(decelerate(1.5)),
          fill: 'backwards',
        }
        const transformIn = [newContent, findPieceBadge(destination.character.id)]
          .filter((layer) => layer !== null)
          .map((layer) => layer.animate(TRANSFORM_IN_KEYFRAMES, inOptions))
        cancelAll(transformOut)

        // Shaman: the frog untransformed elsewhere comes back while the new
        // frog starts its transformation (different pieces, no conflict).
        if (context.next !== null && !sharesCharacter(motion, context.next)) {
          context.release()
        }

        await Promise.all(transformIn.map((animation) => animation.finished))
      } else {
        cancelAll(transformOut)
      }
    } finally {
      restoreOut()
      restoreIn()
    }
  }

  // ---------------------------------------------------------------- Move, Swap, Jump, Fly

  /**
   * Moves the pieces of a motion in a straight line from their origin to their
   * destination, all at the same time and with the same duration (the longest
   * one), so that they arrive together (Swap).
   *
   * A single piece travelling several segments in a row (same motion type,
   * one starting where the previous one ends) is animated as a chain when
   * `chain` is given (jumps only): some speed is kept at each junction.
   *
   * @param groundVelocity Horizontal speed at the start and the end of the
   *        travel (normalized). Null: the travel accelerates then slows down.
   */
  private async animateTravelMotion(
    motion: ActionMotion,
    commit: () => void,
    context: MotionContext,
    timing: TravelTiming,
    chain: ChainTiming | null,
    createEffect?: TravelEffectFactory,
    groundVelocity: number | null = null,
  ): Promise<void> {
    // The pieces are rendered at their destination, then animated from their origin.
    commit()

    const targets = motion.targets.map((target) => requirePositions(target, 'move'))

    let duration = Math.max(...targets.map(({ origin, dest }) => travelDuration(timing, cellDistance(origin, dest))))
    let easing: Easing = groundVelocity !== null ? hermite(groundVelocity, groundVelocity) : accelerateDecelerate

    if (chain !== null) {
      const previous = context.previous !== null && isChainLink(context.previous, motion) ? context.previous : null
      const next = context.next !== null && isChainLink(motion, context.next) ? context.next : null

      if (previous !== null || next !== null) {
        duration *= chain.segmentFactor
        const startVelocity = previous !== null ? junctionVelocity(chain, previous, motion) : (groundVelocity ?? 0)
        const endVelocity = next !== null ? junctionVelocity(chain, motion, next) : (groundVelocity ?? 0)
        easing = hermite(startVelocity, endVelocity)
      }
    }

    await Promise.all(
      motion.targets.map((target, i) =>
        this.animateTravel(target.character.id, targets[i], duration, easing, createEffect),
      ),
    )
  }

  /**
   * Moves a piece in a straight line from its origin to its destination.
   * Optionally plays an effect (scale, rotation, arc...) at the same time
   * on the inner content of the piece (the equivalent of Android's CharacterView).
   */
  private async animateTravel(
    characterId: string,
    { origin, dest }: { origin: Position; dest: Position },
    duration: number,
    easing: Easing,
    createEffect?: TravelEffectFactory,
  ): Promise<void> {
    const element = findPieceElement(characterId)
    if (element === null) {
      return
    }

    const restore = this.setupForMovement(element)

    // Same duration and easing for the position and the effect (as in the
    // Java AnimatorSets): the effect follows the piece along its path (the
    // jump peak and the top of the arc are at mid-distance). The easing is
    // applied BEFORE the keyframe offsets, like an Android interpolator.
    const options: KeyframeAnimationOptions = {
      duration: this.getAnimationDuration(duration),
      easing: toCssEasing(easing),
    }

    try {
      // The position: animates the cell coordinates (--q / --r, see @property in Cell.css).
      const animations: Animation[] = [element.animate(travelKeyframes(origin, dest), options)]

      // The effect, on the inner content so that it acts around the center of
      // the piece, and on the ground shadow, which travels with the piece
      // (same outer element) but stays on the board.
      const content = findPieceContent(characterId)
      if (createEffect !== undefined && content !== null) {
        const cellSize = element.getBoundingClientRect().width
        const effect = createEffect(origin, dest, cellSize)
        animations.push(content.animate(effect.content, options))

        const groundShadow = findPieceGroundShadow(characterId)
        if (groundShadow !== null) {
          animations.push(groundShadow.animate(effect.groundShadow, options))
        }
      }

      await Promise.all(animations.map((animation) => animation.finished))
    } finally {
      restore()
    }
  }

  /**
   * Prepares a piece for its movement and returns a function undoing it.
   * (The highlight is left as it is: it moves with the piece.)
   */
  private setupForMovement(element: HTMLElement, zIndex = 1): () => void {
    // Equivalent of bringToFront(): the moving piece is drawn above the others.
    element.style.zIndex = String(zIndex)

    return () => {
      element.style.zIndex = ''
    }
  }

  // ---------------------------------------------------------------- Fades

  /**
   * Starts the appearance of a piece and returns its animations (none if the
   * piece is not on screen). The piece grows from nothing, with its opacity,
   * and so do its highlight, badge and shine.
   */
  private startFadeIn(
    characterId: string,
    duration: number,
    delay = 0,
    easing = toCssEasing(accelerateDecelerate),
  ): Animation[] {
    // A highlight being lost keeps fading out (see CharacterPiece): it does not reappear.
    const layers = findPieceLayers(characterId).filter(
      (layer) => !layer.classList.contains('character-piece__highlight--leaving'),
    )

    // Each layer grows around its own center (the outer element is positioned
    // with a translate). The individual `scale` property is used instead of
    // `transform`, so that the rotation of an animated highlight goes on.
    return layers.map((layer) =>
      layer.animate(
        [
          { scale: '0', opacity: 0 },
          { scale: '1', opacity: 1 },
        ],
        {
          duration: this.getAnimationDuration(duration),
          delay: this.getAnimationDuration(delay),
          easing,
          // Stays invisible during the delay.
          fill: 'backwards',
        },
      ),
    )
  }

  /**
   * Starts the disappearance of a piece and returns its animations (none if
   * the piece is not on screen). The piece, its highlight, badge and shine
   * stay invisible after the end of the animation (fill: 'forwards') until
   * the caller removes or cancels them.
   */
  private startFadeOut(
    characterId: string,
    duration: number,
    easing = toCssEasing(accelerateDecelerate),
  ): Animation[] {
    return findPieceLayers(characterId).map((layer) =>
      layer.animate(
        [
          { scale: '1', opacity: 1 },
          { scale: '0', opacity: 0 },
        ],
        {
          duration: this.getAnimationDuration(duration),
          easing,
          fill: 'forwards',
        },
      ),
    )
  }

  private getAnimationDuration(duration: number): number {
    return duration * this.speedMultiplier
  }
}

// ---------------------------------------------------------------- Travel

/** Duration of a travel at speed x1, see Timings. */
function travelDuration(timing: TravelTiming, distance: number): number {
  const progress = (distance - TRAVEL_FREE_DISTANCE) / (TRAVEL_FULL_DISTANCE - TRAVEL_FREE_DISTANCE)
  const clamped = Math.max(0, Math.min(1, progress))
  return timing.base * (1 + TRAVEL_MAX_EXTRA * Math.sqrt(clamped))
}

/**
 * Screen vector between two positions, in cells (1 = two adjacent cells).
 * Same layout as Cell.css: x = 1.5 q, y = sqrt(3) (q / 2 + r), in --sp units,
 * and two adjacent cells are sqrt(3) --sp apart.
 */
function screenVector(origin: Position, dest: Position): { x: number; y: number } {
  const dq = dest.getQ() - origin.getQ()
  const dr = dest.getR() - origin.getR()
  return {
    x: (1.5 * dq) / Math.sqrt(3),
    y: dq / 2 + dr,
  }
}

/** Euclidean distance between two positions, in cells. */
function cellDistance(origin: Position, dest: Position): number {
  const { x, y } = screenVector(origin, dest)
  return Math.hypot(x, y)
}

/**
 * Two motions form a chain when the same single piece goes on travelling
 * with the same kind of motion from where it stopped.
 */
function isChainLink(first: ActionMotion, second: ActionMotion): boolean {
  if (first.motionType !== second.motionType || first.targets.length !== 1 || second.targets.length !== 1) {
    return false
  }
  const [a] = first.targets
  const [b] = second.targets
  return a.character.id === b.character.id && a.destPos !== null && b.originPos !== null && a.destPos.equals(b.originPos)
}

/**
 * Speed at the junction of two chained segments. The sharper the turn, the
 * slower: full speed in a straight line, half speed for a 120 degrees turn,
 * a stop for a U-turn.
 */
function junctionVelocity(chain: ChainTiming, first: ActionMotion, second: ActionMotion): number {
  const a = requirePositions(first.targets[0], 'chained')
  const b = requirePositions(second.targets[0], 'chained')
  const u = screenVector(a.origin, a.dest)
  const v = screenVector(b.origin, b.dest)

  const lengths = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y)
  if (lengths === 0) {
    return 0
  }
  const cosTurn = Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / lengths))
  // cos(turn / 2) = sqrt((1 + cos(turn)) / 2)
  return chain.junctionVelocity * Math.sqrt((1 + cosTurn) / 2)
}

/** Keyframes of a straight movement (the cell coordinates are animated). */
function travelKeyframes(origin: Position, dest: Position): Keyframe[] {
  return [axialAt(origin, dest, 0), axialAt(origin, dest, 1)]
}

/** Cell coordinates at a ratio of the way from origin to dest (may be outside [0, 1]). */
function axialAt(origin: Position, dest: Position, ratio: number): { '--q': number; '--r': number } {
  return {
    '--q': origin.getQ() + (dest.getQ() - origin.getQ()) * ratio,
    '--r': origin.getR() + (dest.getR() - origin.getR()) * ratio,
  }
}

/** Returns the origin and destination of a target, or throws if one is missing. */
function requirePositions(target: ActionTarget, name: string): { origin: Position; dest: Position } {
  if (target.originPos === null || target.destPos === null) {
    throw new Error(`Invalid ${name} target : missing origin or destination position`)
  }
  return { origin: target.originPos, dest: target.destPos }
}

// ---------------------------------------------------------------- Sequence helpers

function sharesCharacter(first: ActionMotion, second: ActionMotion): boolean {
  const ids = new Set(first.targets.map((target) => target.character.id))
  return second.targets.some((target) => ids.has(target.character.id))
}

/** Whether `motion` is a single piece travel starting where `teleport` left that piece. */
function isTravelOf(motion: ActionMotion, teleport: ActionMotion): boolean {
  const travelTypes = [ActionMotionType.Move, ActionMotionType.Jump, ActionMotionType.Fly]
  if (!travelTypes.includes(motion.motionType) || motion.targets.length !== 1) {
    return false
  }
  const [travel] = motion.targets
  return teleport.targets.some(
    (target) =>
      target.character.id === travel.character.id &&
      target.destPos !== null &&
      travel.originPos !== null &&
      target.destPos.equals(travel.originPos),
  )
}

function wait(duration: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, duration))
}

// ---------------------------------------------------------------- Transform keyframes

// Values are evenly spaced, like the multi-value ObjectAnimators of the Java version.
// Opacity and scale are applied to the inner content (scale around the center).

const TRANSFORM_OUT_KEYFRAMES: Keyframe[] = [
  { transform: 'scale(1) rotate(0deg)', opacity: 1 },
  { transform: 'scale(1.15) rotate(-8deg)', opacity: 1 },
  { transform: 'scale(1.3) rotate(12deg)', opacity: 0.6 },
  { transform: 'scale(0.75) rotate(0deg)', opacity: 0 },
]

const TRANSFORM_IN_KEYFRAMES: Keyframe[] = [
  { transform: 'scale(0.75) rotate(0deg)', opacity: 0 },
  { transform: 'scale(1.15) rotate(-8deg)', opacity: 1 / 3 },
  { transform: 'scale(0.95) rotate(4deg)', opacity: 2 / 3 },
  { transform: 'scale(1) rotate(0deg)', opacity: 1 },
]

// ---------------------------------------------------------------- Effects

/** Keyframes of an effect played during a travel: on the piece, and on its ground shadow. */
type TravelEffect = {
  readonly content: Keyframe[]
  readonly groundShadow: Keyframe[]
}

type TravelEffectFactory = (origin: Position, dest: Position, cellSize: number) => TravelEffect

/** Jump: a low, quick arc. */
function createJumpEffect(origin: Position, dest: Position, cellSize: number): TravelEffect {
  const distance = cellDistance(origin, dest)
  const arcHeight = cellSize * JUMP_ARC_HEIGHT_RATIO * Math.sqrt(distance / JUMP_ARC_REFERENCE_DISTANCE)
  return createLiftEffect(arcHeight, cellSize, 0)
}

/**
 * Fly: a higher arc, plus a slight rotation (5 degrees toward the direction
 * of the flight at mid-flight).
 */
function createFlyEffect(origin: Position, dest: Position, cellSize: number): TravelEffect {
  const distance = cellDistance(origin, dest)
  const arcHeight = cellSize * FLY_ARC_HEIGHT_RATIO * Math.sqrt(distance / FLY_ARC_REFERENCE_DISTANCE)

  // Same as "destX >= originX" in Java (the screen X only depends on q).
  const direction = dest.getQ() >= origin.getQ() ? 1 : -1
  return createLiftEffect(arcHeight, cellSize, 5 * direction)
}

/**
 * A piece leaving the board: it follows a parabolic arc on the Y axis and
 * scales up (LIFT_SCALE_PEAK at 45% of the way), while its shadow stays on
 * the board, drifting away from it as it goes up.
 *
 * At each end, the shadow of the piece itself fades out (in) while the ground
 * shadow fades in (out): at rest they look alike, in the air only the ground
 * one remains. Their values at the very start and end are left implicit, so
 * they come from the CSS (e.g. no shadow on a highlighted piece).
 *
 * @param arcHeight Height of the top of the arc, in px.
 * @param rotationPeak Rotation at mid-way, in degrees (0 for none).
 */
function createLiftEffect(arcHeight: number, cellSize: number, rotationPeak: number): TravelEffect {
  // A parabola is not linear: it is approximated with many keyframes.
  // 0.45 (scale peak) and 0.5 (rotation peak) are part of the sampled offsets.
  const content: Keyframe[] = []
  const groundShadow: Keyframe[] = []

  for (let i = 0; i <= LIFT_SAMPLES; i++) {
    const offset = i / LIFT_SAMPLES

    const arc = 4 * offset * (1 - offset)
    const height = arcHeight * arc
    const lift = LIFT_SCALE_PEAK - 1
    const scale = offset <= 0.45 ? 1 + lift * (offset / 0.45) : LIFT_SCALE_PEAK - lift * ((offset - 0.45) / 0.55)
    const rotation = rotationPeak * (offset <= 0.5 ? offset / 0.5 : (1 - offset) / 0.5)

    // 0 at rest, 1 once the ground shadow has taken over.
    const handover = Math.min(1, offset / GROUND_SHADOW_HANDOVER, (1 - offset) / GROUND_SHADOW_HANDOVER)
    const relativeHeight = height / cellSize

    const contentKeyframe: Keyframe = {
      offset,
      transform: `translateY(${(-height).toFixed(2)}px) scale(${scale.toFixed(4)}) rotate(${rotation.toFixed(3)}deg)`,
    }
    if (handover > 0.999) {
      contentKeyframe.boxShadow = 'none'
    }
    content.push(contentKeyframe)

    const shadowScale = Math.max(GROUND_SHADOW_MIN_SCALE, 1 - GROUND_SHADOW_SHRINK * relativeHeight)
    const shadowOpacity = Math.max(GROUND_SHADOW_MIN_OPACITY, 1 - GROUND_SHADOW_FADE * relativeHeight)
    const shadowOffset = (cellSize * PIECE_SHADOW_OFFSET + height * GROUND_SHADOW_DRIFT).toFixed(2)
    groundShadow.push({
      offset,
      translate: `${shadowOffset}px ${shadowOffset}px`,
      scale: shadowScale.toFixed(4),
      opacity: (shadowOpacity * handover).toFixed(4),
    })
  }

  return { content, groundShadow }
}

// ---------------------------------------------------------------- DOM lookup

/** Finds the DOM element of a piece (see data-piece-id in CharacterPiece). */
function findPieceElement(characterId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-piece-id="${characterId}"]`)
}

/** Finds the inner element of a piece: the equivalent of Android's CharacterView. */
function findPieceContent(characterId: string): HTMLElement | null {
  return findPieceElement(characterId)?.querySelector<HTMLElement>('.character-piece__content') ?? null
}

/** Finds the shadow drawn on the board under a jumping or flying piece. */
function findPieceGroundShadow(characterId: string): HTMLElement | null {
  return findPieceElement(characterId)?.querySelector<HTMLElement>('.character-piece__ground-shadow') ?? null
}

/** Finds the badge of a transformed piece (the character it comes from), if any. */
function findPieceBadge(characterId: string): HTMLElement | null {
  return findPieceElement(characterId)?.querySelector<HTMLElement>('.character-piece__transformed') ?? null
}

/**
 * Finds everything drawn for a piece: the piece itself, its highlight, its
 * badge and its shine. They appear and disappear together.
 */
function findPieceLayers(characterId: string): HTMLElement[] {
  const element = findPieceElement(characterId)
  if (element === null) {
    return []
  }
  return [
    ...element.querySelectorAll<HTMLElement>(
      ':scope > .character-piece__content, :scope > .character-piece__highlight, ' +
        ':scope > .character-piece__transformed, :scope > .character-piece__shine',
    ),
  ]
}

function cancelAll(animations: readonly Animation[]): void {
  for (const animation of animations) {
    animation.cancel()
  }
}