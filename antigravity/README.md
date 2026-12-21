# NoLang

**[NoLang](https://no-lang.com/?utm_source=antigravity&utm_medium=referral&utm_campaign=nolang-plugin)** is an AI video generation service: you describe a video in plain words and it makes one with a script, narration, pictures and BGM. With this plugin you ask Antigravity for a video and get back a link to watch it.

## Before you start

- **Node.js 20 or later** (install it from [nodejs.org](https://nodejs.org/)).
- **A NoLang account.** NoLang has a free plan, on which you can make up to 3 videos to try it out (see [plans and pricing](https://no-lang.com/pricing?utm_source=antigravity&utm_medium=referral&utm_campaign=nolang-plugin)).
- The first time you ask for a video, the agent asks you to sign in to NoLang: open the URL it gives you, sign in and press "Allow". The login expires if it is not used for 30 days.

To install it from a terminal, run `agy plugin install https://github.com/mvrks-inc/nolang-plugin`, then start a new conversation. To update, run the same command again.

## Make a request

```
Make a 60-second video introducing what you can do with NoLang, the AI video generator
Make a video explaining tips for working from home, with a calm female voice and piano BGM
Use this photo (~/Desktop/product.png) as the background and make a vertical video introducing our new product
```

- A watch URL appears in 1–2 minutes. You can play the video while it is still being generated; the rest grows while you watch. Nothing tells the agent when the video is complete: to know, ask "Is the video done?".
- If you ask for a vertical video or state a length, you get that. If you don't, the video is 16:9 and the length is set to fit the content. The video is made in the language of your request.
- Local photos and videos are uploaded as your own assets and used in the video. Voice, BGM, sound effects and fonts are chosen from descriptions.
- "Fix this part of this video" makes a fixed video and keeps the original video. If you want the finished mp4, say "give me the mp4 link when it's done".

## What's included

- **Skills**: `make-video` (make a video, fix a finished one or check on one), `recreate-your-video` (recreate a video you have as an editable NoLang video) and `remix-your-video` (make another video by the same creator from one of your own videos).
- **A hook** that approves, without a permission prompt, the plugin's own `nolang` commands that cannot send a local file (the routine steps of making a video, reading your account, searching NoLang's assets and templates) and reading the skills' own files. Anything that can send a local file still asks you.
- No MCP server. The subagents of your session write the script and the screens (when they cannot, the NoLang server writes them).

## Requirements and limits

- On every start, the plugin fetches the program body from `api.no-lang.com`, verifies its signature and runs it. A body with no signature, or with a signature that does not match, is not run.
- Each search of assets (voices, BGM, fonts, …) or templates uses 5 NoLang credits; looking up an asset by its id is free.
- Corporate HTTP proxies are not supported.

## Help

For questions and problems, open an issue at https://github.com/mvrks-inc/nolang-plugin/issues. Attach the result of asking your agent to "run nolang doctor", or the watch URL. See also the [full README](https://github.com/mvrks-inc/nolang-plugin#readme), NoLang's [terms](https://no-lang.com/terms?utm_source=antigravity&utm_medium=referral&utm_campaign=nolang-plugin) and [FAQ](https://no-lang.com/faq?utm_source=antigravity&utm_medium=referral&utm_campaign=nolang-plugin).

License: Apache-2.0
