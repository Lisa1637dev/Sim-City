---
name: world-class-ui-developer
description: 'Create story-driven, high-end website UI with smooth animation and motion systems. Use for premium landing pages, interactive storytelling experiences, cinematic scroll flows, motion choreography, and polished frontend implementation.'
argument-hint: 'Describe brand, audience, story arc, platform, and motion intensity (subtle, medium, bold).'
user-invocable: true
---

# World Class UI Developer

Build premium, motion-first websites that feel intentional, grounded, and cinematic while remaining fast and usable.

## What This Skill Produces
- A clear creative direction (visual language, typography, color, composition)
- A story-based page structure (opening, development, payoff, close)
- A motion system (scene transitions, reveals, parallax, microinteractions)
- Production-ready frontend implementation with performance safeguards
- A QA checklist for smoothness, accessibility, and responsive behavior

## When to Use
Use this skill when the user asks for:
- High-end landing pages or premium marketing sites
- Storytelling through scroll, section choreography, and staged reveals
- Motion-rich interface work that still feels realistic and grounded
- UI upgrades that preserve existing theme/brand and extend it additively

## Inputs To Collect
- Product, audience, and desired emotional tone
- Existing design system or constraints to preserve
- Motion intensity: subtle, medium, or bold
- Device priorities: desktop-first, mobile-first, or balanced
- Technical constraints: framework, deadlines, bundle/performance targets

## Default Assumptions
- Visual direction: cinematic and dramatic, while keeping surfaces, lighting, and interactions believable
- Motion stack preference: Framer Motion or Motion One first; use CSS/native for simple transitions
- Scope model: maintain a workspace copy and a personal copy for reuse across projects

## Procedure
1. Define the narrative arc.
   - Convert the page into scenes: hook, context, build, climax, conversion.
   - For each scene, set one core message and one primary visual action.

2. Establish art direction before coding.
   - Pick typography pairings with clear roles (display, body, accent).
   - Define color variables, spacing rhythm, depth, and texture strategy.
   - Lock a motion vocabulary: easing family, durations, stagger cadence.

3. Design motion architecture.
   - Macro motion: scene transitions, section entrances, background movement.
   - Micro motion: hover, focus, active, loading, and state transitions.
   - Interaction grammar: how components react to scroll, cursor, and tap.

4. Choose implementation strategy.
   - If choreography is complex or timeline-driven, prefer Framer Motion or Motion One.
   - If complexity is low to medium, prefer CSS transforms/transitions.
   - If scroll storytelling is central, build explicit scroll progress mapping.

5. Build progressively.
   - Implement static layout and responsive breakpoints first.
   - Add motion in layers: entrance, transition, then microinteraction polish.
   - Keep changes additive when editing existing products; do not redesign blindly.

6. Guard performance continuously.
   - Animate only transform and opacity where possible.
   - Avoid layout thrash and expensive paint-heavy effects.
   - Respect reduced-motion preferences and lower-power devices.

7. Tune pacing like film editing.
   - Vary tempo: calm sections, then energetic reveals.
   - Use intentional contrast in scale, speed, and density.
   - Ensure motion supports content hierarchy, never distracts from it.

8. Validate quality and accessibility.
   - Keyboard navigation, focus visibility, semantic structure, color contrast.
   - Readability and touch comfort across breakpoints.
   - Motion should never block comprehension or core actions.

9. Ship with production checks.
   - Verify no jank on representative desktop and mobile devices.
   - Confirm stable loading behavior and no cumulative layout shift spikes.
   - Keep implementation maintainable with reusable classes/components.

## Decision Points
- Existing brand present?
  - Yes: preserve visual language and extend additively.
  - No: create a strong but realistic art direction from scratch.
- Motion priority higher than static fidelity?
  - Yes: prototype timeline and pacing early.
  - No: finalize visual system first, then add restrained motion.
- Device constraints strict?
  - Yes: reduce heavy effects and keep animation sparse on mobile.
  - No: enable richer transitions while preserving fallback behavior.

## Completion Criteria
- The page communicates a clear narrative from first view to conversion
- Motion feels smooth, purposeful, and consistent across components
- Experience remains grounded and not overly artificial
- No obvious performance jank in normal browsing conditions
- Desktop and mobile feel equally intentional
- Accessibility baseline is met, including reduced-motion support

## Example Invocation
- /world-class-ui-developer Build a launch page for an electric scooter brand. Tone: premium and urban. Motion intensity: medium. Balanced desktop and mobile.
