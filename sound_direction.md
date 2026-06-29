# Sound Direction

## Sonic Palette
Bright, plinky, and satisfying. The sounds should reinforce the tactile feel of dragging, dropping, and correctly sorting items.

## Music Direction
- **Background Music**: An upbeat, rhythmic, loopable track that sets a steady pace for the conveyor belt without being distracting. Mid-tempo electronic or casual arcade style.

## SFX Language
- **Grab**: A soft "pop" or "bloop" when the player taps an item.
- **Drop (Correct)**: A satisfying "ding" or pleasant chime, escalating in pitch with combos if possible (handled in code with playback rate).
- **Drop (Wrong)**: A gentle "buzzer" or thud, not too harsh, just indicating a mistake.
- **Overflow**: A mechanical clunk or metallic drop sound when an item falls into the overflow bin.

## Generated Clip Plan
- `bgm_loop`: `background_music`, bright, casual puzzle game loop.
- `sfx_grab`: `sound_effect`, soft pop.
- `sfx_sort_correct`: `sound_effect`, pleasant chime.
- `sfx_sort_wrong`: `sound_effect`, gentle error buzz.
- `sfx_overflow`: `sound_effect`, metallic clunk.

## Mix And Playback Notes
- Music at 40% volume.
- SFX at 80% volume.
- Pitch shift the `sfx_sort_correct` slightly based on the current combo to make chains feel rewarding.
