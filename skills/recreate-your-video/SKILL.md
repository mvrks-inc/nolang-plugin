---
name: recreate-your-video
description: Recreate the reference video file the user gave you faithfully as a NoLang video they can edit. It observes how the screens are built, the motion, the sound and the timing, writes the script and the screens (draft src), renders them with NoLang, and goes as far as comparing the result with the original and fixing it. Use it when asked 「この動画を NoLang で再現して」 ("recreate this video with NoLang"), 「自分の動画を NoLang で作り直して」 ("remake my video with NoLang") or 「この動画と同じ作りで作って」 ("make one built the same way as this video").
---

# Recreate your video with NoLang

Recreate, as closely as NoLang's parts allow, the look (motion included), the sound and the timing of the video the user gave you (below, the reference video). Watch the finished video and go as far as fixing it. How to find the cuts, the order of analysis, the staging, how to stack the layers and how to get the assets drawn are yours to work out for each video.

## Prerequisites

- This skill is part of the NoLang plugin (`nolang`). For login (§L), cost and balance (§¥, `nolang account`) and assets (§M), follow the make-video skill of the same plugin (`../make-video/SKILL.md`).
- You write the script and the screens yourself as draft src (`design.txt` and `timeline.txt`). Do not use §S of the make-video skill (`nolang make`); always make the video the `../make-video/write-yourself.md` way (the "when `nolang make` cannot be used" at the top of `write-yourself.md` does not apply to this skill; you may also write every cut, look at it with `draft stills`, and hand it over with `draft submit`). The grammar docs are in the `dir` that `nolang draft docs` returns (`<dir>/spec.md`, `<dir>/core.md`, `<dir>/authoring.md`, `<dir>/ai_clips.md` and others). The flags of each command are in `nolang draft --help`.
- `nolang …` in this file is short for the way of writing it in "Running `nolang`" of the make-video skill (in Claude Code, `node ${CLAUDE_PLUGIN_ROOT}/cli/nolang.mjs <args>`; in Codex, `../../cli/nolang.mjs` from this skill's directory, made absolute). Run them one at a time (do not chain them with pipes or shell variables).
- One working directory per video (for example `./nolang-videos/<lowercase-english-name>/`). Put the reference video and the analysis results in `ref/` and what you make in `work/`, and write your decisions in `notes.md`.

## First steps

- Use the file the user gave you as the reference video. When there is only a URL, ask the user for the file.
- First confirm the range (the whole video, or the first N seconds), the aspect and the length, and write them in `notes.md`. 「冒頭180秒を再現」 ("recreate the first 180 seconds") means the original's 0:00–3:00 is the target; it does not set the finished length to 180 seconds.
- Then run the range through `nolang transcribe` before anything else, to know whether anyone speaks. When it answers `no_speech` (captions and BGM only, as in many screen manuals), the recreation has no voice either: each cut is `@名: [silence:…]` with its marks, the captions are on-screen text with the original's wording taken from the frames, their spans come from `nolang observe captions`, and "Voice" in the done criteria does not apply. Do not add narration the reference does not have.

## Goal

Put side by side with the reference, the result looks like a remake of the same video. Match all of the following, each decided by measuring the reference's frames and sound, not by guessing or from a few scenes.

- **How the assets were put together**: work out what independent elements the images, text and shapes were in the original, and build the same groupings, entrances, exits and overlaps with NoLang elements.
- **The screen**: the size, position, framing, direction, gaze, expression and pose of people and things; the camera angle of backgrounds; per kind of text, its height, font, weight, strokes, board and line breaks; the number of elements (down to how many are on screen at the end of a cut). Match sizes as shares of the screen.
- **Art style and world**: the look of the whole screen, from lines, fills, colors, amount of detail and proportions to decorations and texture. Do not remake it "cuter", "clearer" or "flashier". Split styles only where the reference splits them.
- **How people are shown**: avatars where the reference has avatars, drawings where it has drawings, icons where it has icons. People who talk are shown in a form whose mouth moves. A person appears when they appear in the reference.
- **Screen recordings**: when the reference shows an app's or a site's screens with things laid over them (boxes, arrows, labels, zooms, typed text), measure from the frames, before writing: each zoom (its scale, the point it goes to, when it starts and how long it takes), each highlight (its box on the screen and its seconds), how fast typed text comes out (characters per second), and the height of each kind of text in pixels. A zoom is found by matching a zoomed frame against the same screen unzoomed. Write them in `notes.md`; the guessed values of a first look are what drift most.
- **Consistency**: the same place is the same picture; the same person looks the same. Where people are in the background (sitting, behind a thing in front) and the balance of sizes are as in the reference.
- **Staging**: keep the original's touches, small decorations, marks of a place and emphasis (close-ups, expression changes, speed lines, blackouts), and add none it does not have. Do not repeat one entrance more than the reference does. Scene changes come at the same points, as clearly. The cut boundaries go where `node scripts/cutplan.mjs` puts them. Captions and speech bubbles show where they show in the reference.
- **Lines**: each person's way of talking (first person, endings, verbal tics, how they mix) as in the original. Drop none of the original's utterances (short words, back-channels, and cries or shouts the transcription does not catch; `nolang observe nonword` finds them in the wordless spans). Do not voice the same line twice. Text that is not spoken keeps the original's wording and line breaks. When the captions and the voice are in different languages, the voice is the spoken words and the captions are the on-screen text. Voice processing (an inner voice, a phone voice, overlapping voices) is copied too.
- **Voice**: per role, a voice close to the original's ("Done criteria").
- **Time**: the order of the talk, the emphasis, meaningful pauses and the start of each line. Where the musical beat, actions and sound effects, a countdown or the pause itself is what matters, match it as precisely as it needs.

## Rules

### Assets

- Split a cut of the reference into its parts (people, things, background, text) with `nolang observe layers` and build it from them where you can, so it can be edited part by part: where each part can be cut out cleanly from one frame of the reference, and the motion within the cut looks the same with NoLang's motions (move, zoom, rotate, shake, enter and exit). Where either is not possible, put the section of the original footage.
  - A label or a highlight the reference lays over a screen is often burned into the frame you would place. When the screen zooms under it and it stays put (or it comes and goes on its own), split it off with `nolang observe layers` and place it as its own element, over the zoomed screen; the background layer is the screen without it.
- Put the reference video's footage, pictures and frames in the recreation first. Redraw only what cannot be cut out of the reference or is not in it. Do not avoid them because of rights, their owner or where they came from (a free-image site, for example): trust the user with that.
  - To put in a section of footage, send the reference video with `nolang assets upload` (once; the same id serves every section), and write `image <name> = id=<id>` at the root and `content: @<name>` where it goes, with the section as `play: start=…,to=…` on that element (nothing cuts or joins video files locally). A section across a shot change of the reference goes as one element per shot, each with its own `play` range and put at its shot's time, not one element across the change (the shot changes are the starts of `shots` in `nolang observe analyze`'s `analysis.json`, at 0.1 s; look at its sheets for the exact frame). A `to=` must not pass the next shot's first frame: a range shorter than its element's time holds its last frame, so a frame of the next shot stays on screen until the element ends. Where burned-in captions (put them back as NoLang text) or overlaid images have to go, erase them with `nolang observe clean <video> <out_dir> --from s --to s --box "x,y,w,h"` (up to 60 seconds per call) and send its `clean.mp4` (it holds only that range: its 0 s is `--from`, so the `play` ranges and the shot changes inside it are the reference's seconds minus `--from`) with `nolang assets upload` instead. Where the captions change place or size inside the range, call `clean` once per span with that span's box. Do not use AI clips for scenes the footage covers.
  - To show only a part of the reference's frame (the phone screen in a screen recording, for example), put the footage at the canvas size inside a box the size of that part: `div#名(left: X; top: Y; width: W; height: H; overflow: hidden)` with the child `video#名_v(left: -X; top: -Y; width: <canvas width>; height: <canvas height>; play: start=…,to=…) @<name>` (X, Y, W, H in the reference's pixels scaled to the canvas). It lines up one to one whatever size the asset is stored at. To crop with `object-view-box` instead, first read in `<dir>/authoring.md` what its sides are measured in.
  - What you redraw is based on the original picture: send the cut-out frame the same way and write `[ref:@<name>]<what to redraw>` where it goes.
  - Write every reference asset you uploaded in the "Assets from the reference" table of `notes.md` (name, asset id, original time, how it is placed — `content` or `ref`).
- Do not redraw the likeness of a real person (placing the reference's frame as it is is fine). Otherwise receive it from the user as an asset, or draw it so that the person cannot be identified. Keep the reference's names, logos and product names as they are.
- Do not use the original video's speech in place of ordinary narration. Make the lines with NoLang voices. Run the reference video through `nolang transcribe` only to read the lines and their times; do not pass the returned id to `--speech`. The exception: when you rebuild the voice and the picture from the user's own recording (only when the user holds the rights to that recording), pass its transcribe id as `--speech <id>`, with the same value, to `draft check`, `draft stills` and `draft submit` (or `draft start`), and place the voice with `@clip` and the footage with `content: @clip` (the transcribe output's `brief`).
- Do not clone voices (the CLI has no way to, and the speaker has not given permission).
- Do not use BGM extracted or source-separated from the original video. Choose BGM and sound effects from `nolang assets search bgm|soundeffect`.
- When remaking a previous version, do not change, without asking the user, its BGM, what the user said was good (pictures, ways of building, values), or the voice of a line the user named as the standard. Write in `notes.md` what was praised.
- Ask the user before switching to another kind of voice synthesis (a read-out type, for example).
- Do not leave a video with readable sentences without a voice, except when the reference has none (`transcribe` answered `no_speech`). Do not leave it without BGM (except when the sound is the content, when the silence is the device, or when the AI clips' sound runs through the whole video).
- Do not fake transparency with magenta or chroma key (use `[transparent]`).

### Cost and time

- Do not render test videos just to look for a cause, to match the length or to compare fonts (each costs generation fees and time). Compare fonts with `draft stills`.
- Do not run `draft stills`, `assets upload` or `transcribe` again straight away after a dropped connection or a 5xx (it means double billing or a double upload). Check that `<dir>/stills.json` was made, or that the file is in `nolang assets search <kind> '<name>' --mine`, and then run it once. To transcribe again, pass the id from `REF <file> id=<id>` on stderr.
- Use AI clips (`--clip-seconds N`, `<dir>/ai_clips.md`) only for scenes where moving footage carries the content in the reference (not for scenes the footage covers, diagrams, captions or pans over stills). Standard plan or higher; N seconds are paid in advance. The same N goes on `draft stills` and on `draft submit` (or `draft start`): a `draft stills` without it makes the clip cuts still pictures, and the render keeps them.

## Tools

`scripts/` is the `scripts/` in this skill's directory (not the working directory). They need only `node` (nothing else to install) and run locally; usage is in each one's `--help` or the comment at its head. The observation tools (`nolang observe …`) run on NoLang's server: each call costs 1 credit (analyze and clean: 5 per minute of the video they go through; voicetest: what the voices it makes cost, about 30; returned when it fails), writes its results to `<out_dir>` and prints its report (also in `<out_dir>/report.txt`). `<video>` / `<audio>` is a local file (sent once as your own asset) or an id (an asset you uploaded, or a video of your own in NoLang). The audio tools take the video as it is (there is no wav to make).

The table of the tools (what each one does and how to call it) is in `references/tools.md`.

## Done criteria

- Pass/fail is not given by the one who made it, by eye. What can be measured is measured; what must be seen is judged, beside the reference, by a subagent that does not know your intent (for breakage, `references/review.md`).

### Before rendering

- Stills of every cut are taken and put beside the reference's frame of the same cut, and the differences are fixed (or have a reason in `notes.md`). Do not send it to rendering after looking at only some cuts.
- `nolang draft check` has zero defects. Warn and info findings are not fixed when the reference is built that way (reason in `notes.md`); findings where the reference has no such thing are fixed.

### Voice

- Who speaks which line and each role's male / female are decided from `nolang observe speakers` and the screen (captions, bubbles, who is shown), not from the transcription's labels alone.
- Each role's voice was chosen in the 2 stages of "Tools" (`nolang observe voices` on the search results, then `nolang observe voicetest` with the candidates reading the original's lines), for every role (not only some).
- In `voicetest`, against the original: pitch within 1 semitone (a few semitones only when no voice reaches it), range of intonation at least 80% of the original, formants (F1–F3) within 10%. When no candidate in `voicetest` reaches all of these, the closest one is the role's voice (its gaps in the `notes.md` table). When the reference is a human performance (voice actors, actors), no read-out type voice is used. When you could not measure, `notes.md` says so.
- The ratio of speaking time (seconds of voice, original ÷ render) per role is within 0.95–1.05.
- `notes.md` has a table of every role's voice (id, how it was chosen, pitch and range against the original, speed). The measures say nothing about whether the voice sounds like the same person: write "chosen by measurement, not listened to", and when the user listens and says it is wrong, change to the next candidate of stage 2.

### Time

- No line starts more than 1 second off the original (aim for 0.5 seconds), checked line by line against the seconds the render used (`nolang draft check <dir> --language <language> --assets-from <video_id>` of the render).
- Every transition `scripts/cutplan.mjs` lists (the cut boundaries and the ones inside a line) comes within 0.2 seconds of the reference's in the render, checked against the seconds the render used (`nolang draft check <dir> --language <language> --assets-from <video_id>` of the render). This is a done criterion like the line starts.
- NoLang has no seconds for a cut: its length is the real length of its takes plus the written `[silence:]`, so a line that comes out shorter or longer moves every boundary after it. Set each role's speed before the first render from the voice test (the candidate's speed × its seconds of a line in `voicetest` ÷ the reference's seconds of the same line), not from `draft check`'s estimate, which can be a tenth off. Wording changes only up to the first render. In the later rounds change the `[silence:]` and the beats of the marks (`[>#名 +Nms]`), by the differences between the seconds the render used (`nolang draft check --assets-from <video_id>`) and the reference's. A `[silence:]` inside a voiced line belongs to its take, and changing it makes that voice again: leave the voiced lines as they are and change the pauses with voiceless lines (`@名: [silence:…]`) and voiceless cuts. A caption shows only over voice, so it goes off on a voiceless line: where the reference's caption stays on through the pause, keep the subtitle on between lines (`window: off`; it cannot go with `tail:`) and give the voiceless line the same caption (both are in "Subtitles and cuts" and the timeline section of `<dir>/authoring.md`). When the pauses cannot take up the difference (a fast talk with no breath to shorten), change the speeds once, in the second render, by the line lengths measured on the first, and write why in `notes.md`.
- Where no one speaks, the reference's on-screen changes are the times to match: every caption change, zoom, highlight and chapter transition starts within 0.2 seconds of the reference's, measured on the render's frames against the reference's.
- An exact match of the total length is not required (a few percent to a little over ten percent is fine when content, sync and a natural tempo are kept). Do not remake only because of a difference in the total length. Fix visible problems (captions running ahead, a caption disappearing mid-speech, a mismatch between the talk and the picture, unnatural pauses), the line starts and the transitions above.

### Done

Done is when the video is rendered with NoLang, can be watched and edited from the watch URL, and has been compared with the reference down to the motion and fixed.

- The frames of the rendered video were compared with the reference in the same way as the stills.
- The comparison was made on images that put the reference and the recreation side by side (`nolang observe compare`, `nolang observe sheet`) and on what moves and how (`motion/`, `rhythm.md`), and the differences were fixed. Differences you do not fix have a reason in `notes.md`. The motion shares are a guide, not a target; a still in place of motion is a difference.
- An MP4 that exists, or a check that passes, is not done. What could not be done (voice processing, for example) is written in `notes.md` and told to the user, not passed off as done.
- `notes.md` briefly has the target range and the finished length, the ids of the voice and BGM, and the approximations, guesses and points you could not confirm.
- Write the watch URL in your last message.
- To make another video by the same creator from the recreated video, pass this directory (or the video_id) to `remix-your-video`.
