# T. Make it in the form of a template or of another video (only when the user asks for a template, or says 「この動画みたいに」 ("like this video"))

Read this from §T of `SKILL.md`. All paths in this file are relative to this skill's directory, and the § sections it names are those of `SKILL.md`.

- **Find a template**: `nolang templates '<what kind of template: its use or structure>' --aspect <aspect>` returns NoLang's templates, closest first (`template_video_id`, `title`, `description`, `aspect_ratio`, `duration_s`). Describe what the video is for (「不動産の物件紹介」 "a property tour", 「社員研修の解説」 "staff training") rather than its colours or mood, and always give the aspect of the video you will make (the text is not read for it). Templates come in the user's language; when the video is in another language, add `--language <code>`. With no text it returns the recommended ones. Search once for a video and choose from what it returns — read each `description`, and when none fits the request, make the video without a template and say so.
- **Use it**: write `[video:<template_video_id>]` in the request text of `nolang make` (§S). The video is made in that template's form (structure and look) on the topic of the request. The same works with one of the user's own videos: `[video:<video_id>]` (the UUID in its watch URL).
- Tell the user the title of the template you chose, together with the other values you decided.
- When you write the draft yourself, read the template's draft with `nolang draft pull` (`write-yourself.md`).
