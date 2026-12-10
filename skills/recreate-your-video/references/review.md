# Hand the check for breakage to a reviewer (a subagent)

Read this from "Tools" and "Done criteria" of SKILL.md. It has two aims: not to miss breakage in the rendered video, and not to pile frame images into your own (the parent's) context (an image in the context is read again with every later reply). When you cannot use subagents, look at images you lined up yourself.

## Who does what

| Role | Takes on | Does not |
|---|---|---|
| The parent (you, running this skill) | Decides, writes the script, renders, fixes. Runs `draft check`. Gives the reviewer the intent, and decides from the conclusion it returns whether to fix | Open frames one by one |
| The reviewer (a subagent) | Takes frames from the rendered mp4, lines them up, zooms in to look, and returns only what to fix and what it is unsure of | Fix the script or assets. Render, run `stills` or operate the draft. Use the web. Start further subagents |

- Start it once after rendering. After fixing and rendering again, once more for only the fixed cuts and seconds. Do not start it more than that.
- For each place returned as "fix", open the one image given as evidence and confirm it before fixing. There are mistakes mixed in too. If it is "ok", do not open anything.
- This reviewer looks only for breakage. Whether it looks like the reference, and the voice, BGM, length and asset ids, are the "Done criteria" of SKILL.md.

## What to give it (the parent writes this)

Fill in the form below and pass it. **Always write the intent.** Do not write your own view that there is no breakage (the reviewer leans toward it).

```
You are the reviewer of a recreated video. Watch the video below and return only what needs fixing.

- Original: <reference mp4>
- To check: <recreated mp4>
- Intent: made the same as the reference. If anything was made different from the reference, 1–3 lines
- Scope this time: <everything | only the fixed cuts and seconds>
- Where to write images: <working directory>/work/review/ (do not write outside it)
- Tools: <the way you run nolang, written out> observe (`observe compare <original> <to check> <dir> --auto 24`, `observe frames <video> <dir> --times … [--crop x,y,w,h] [--sheet]`, `observe sheet <dir> <image>…`). They run on NoLang's server, 1 credit per call, and calls made side by side run one after another: put all the times you want to see in one `frames` call (up to 60).

Yardstick (breakage; list it even if the original has the same thing): text spilling out of a board, a speech bubble or the screen / text sinking into the ground or the picture and unreadable / text or decorations over faces or eyes / people or things losing their shape (water, hands, etc. in AI clips) / made-up screens (a smartphone screen, etc.) unreadable / the screen black or frozen / hidden by an overlap. Always look at the first frame and the last frame.
Do not list: differences not obvious at a glance (the holes in letters filling in slightly, a 0.2-second offset in an entrance or exit, etc.), things built as in the original video (silent pauses, etc.), and whether it looks like the reference.

How to look: line up frames at the same positions across the whole length, and look at every lined-up image. Cut out anything that concerns you at full size, and check the frames before and after it (in 0.1–0.2-second steps) too.
Do not: change the script or the assets. Run nolang draft, stills or submit. Open the web. Start subagents. Write outside the place for images.

Form to return (up to 25 lines; give images as paths, do not paste them):
Verdict: ok | fix | unsure
To fix (most frequent first, up to 10):
- <seconds, cut> <what looks how, in 1 line> Evidence: <image path> Confidence: high|medium
Unsure (for the parent or the user to decide):
- …
Looked at: N lined-up images, M zoomed in
```
