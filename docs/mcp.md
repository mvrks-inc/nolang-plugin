# NoLang MCP server

NoLang turns a conversation into a narrated video. The AI client writes the script and the screens (or hands over a plain request), and NoLang renders a video with narration, captions, visuals and music, and returns a link.

| | |
|---|---|
| Endpoint | `https://api.no-lang.com/agent/mcp` |
| Environment | Production |
| Transport | Streamable HTTP. Send one JSON-RPC message per `POST`; the response is JSON. The server does not open an SSE stream (`GET` returns 405) and does not accept batches. |
| Sign-in | OAuth 2.1, no API key |
| Tools | 19 |

## Set up

1. Add `https://api.no-lang.com/agent/mcp` to your client as a remote MCP server. Leave the client ID and client secret empty.
2. Your browser opens the NoLang sign-in page. Sign in, or create an account there.
3. Agree to the terms if asked, and allow the connection.
4. Ask for a video, for example: "Make a 60-second video explaining how photosynthesis works."

To disconnect, remove the connector in your client.

## Authentication

- Authorization code flow with PKCE (`S256`). Clients are public clients (`token_endpoint_auth_method: none`).
- Client registration: client ID metadata documents or dynamic client registration.
- Scope: `nolang`.
- Discovery: `https://api.no-lang.com/.well-known/oauth-protected-resource/agent/mcp` and `https://no-lang.com/.well-known/oauth-authorization-server`.
- Refresh tokens are rotated. Token revocation is supported.

## Permissions

The tools act as the signed-in user and reach only:

- the user's own videos, uploaded assets and characters
- NoLang's public templates and asset library
- the account's email address, language, plan and remaining credits

No tool deletes a video or an asset, buys credits, changes the plan, charges a payment method, or publishes a video to another service.

## Tools

**Read** does not change anything the user has made. **Write** creates something new. **Sensitive write** cannot be undone, so the client should ask the user every time.

| Tool | Class | What it does | Side effects |
|---|---|---|---|
| `nolang_draft_docs` | Read | Reads the guide for writing a draft | None |
| `nolang_draft_check` | Read | Checks a draft before it is submitted | None |
| `nolang_draft_pull` | Read | Reads the draft of a template or of the user's own video | None |
| `nolang_templates` | Read | Finds templates | Uses 5 credits |
| `nolang_assets_search` | Read | Finds voices, music, sound effects, images, footage, avatars and fonts | Uses 5 credits (none for `kind=speech`) |
| `nolang_assets_inspect` | Read | Shows the details of one asset | None |
| `nolang_assets_upload_status` | Read | Shows whether an uploaded file is ready | None |
| `nolang_character_list` | Read | Lists the user's own characters | None |
| `nolang_character_inspect` | Read | Shows a character's costumes, expressions and voices | None |
| `nolang_video_status` | Read | Shows the state of a video and its links | None |
| `nolang_account` | Read | Shows the plan, the remaining credits and whether a video can be made now | None |
| `nolang_draft_submit` | Write | Makes a video from a draft | Creates a video and uses credits |
| `nolang_draft_continue` | Write | Sends the next part of a draft that is being submitted in parts | Adds to the video being made |
| `nolang_make_video` | Write | Makes a video from a plain request | Creates a video and uses credits. May look things up on the public web, and reads web pages whose address is in the request |
| `nolang_edit_video` | Write | Makes a changed version of a finished video | Creates a new video and uses credits; the original stays as it is. Reads web pages whose address is in the request |
| `nolang_transcribe` | Write | Transcribes the user's uploaded recording for use in a video | Saves the transcript and uses credits by length |
| `nolang_assets_upload_start` | Write | Starts the upload of a local file | Creates upload URLs that work for 1 hour |
| `nolang_assets_upload_finish` | Write | Adds the uploaded file to the user's assets | Creates an asset and uses 1 credit |
| `nolang_video_cancel` | **Sensitive write** | Stops a video that is being made | The video cannot be resumed. Credits are charged for what was already made |

## Inputs and outputs

`tools/list` returns the full JSON Schema of every input. Required inputs are in bold.

### Making a video

| Tool | Inputs | Output |
|---|---|---|
| `nolang_draft_docs` | **`path`**, `section` | The text of the guide, or a list of its files or sections |
| `nolang_draft_check` | **`design`**, **`timeline`**, `aspect`, `language`, `assets_from`, `speech_file_ids`, `video_id`, `profile`, `open_ended` | `defects` (must be fixed), `findings` (advice), `cuts`, `report` |
| `nolang_draft_submit` | **`title`**, **`aspect`**, **`language`**, **`design`**, **`timeline`**, `cuts`, `assets_from`, `speech_file_ids`, `ai_clip_seconds`, `resolution`, `editable` | `stage`, `video_id`, `watch_url` |
| `nolang_draft_continue` | **`video_id`**, **`design`**, **`timeline`**, `end` | `waiting_for` (the parts that have not arrived yet) |
| `nolang_make_video` | **`request`**, `language`, `aspect`, `seconds`, `idempotency_key` | `stage`, `video_id`, `watch_url` |
| `nolang_edit_video` | **`video_id`**, **`request`** | `stage`, `video_id` of the new video, `watch_url` |
| `nolang_video_status` | **`video_id`** | The state, `playable`, `watch_url`; when completed, `download_url` (MP4) and `copyright` (credits to show when publishing) |
| `nolang_video_cancel` | **`video_id`** | `cancelled` |

### Templates and assets

| Tool | Inputs | Output |
|---|---|---|
| `nolang_templates` | `q`, `aspect`, `language`, `input_type`, `limit` | Templates with their `template_video_id` |
| `nolang_draft_pull` | **`video_id`** | `design`, `timeline`, `brief`, `casts`, `cuts` |
| `nolang_assets_search` | **`kind`**, `q`, `scope`, `language`, `limit` | `results` with a reference for the draft and a `preview_url` |
| `nolang_assets_inspect` | **`kind`**, **`asset_id`**, `language` | The asset's details, such as size, length, expressions or supported languages |
| `nolang_character_list` | `query` | Characters with their id, name and thumbnail |
| `nolang_character_inspect` | **`character_id`** | Costumes, expressions, motions and voices |

### Using the user's own files

| Tool | Inputs | Output |
|---|---|---|
| `nolang_assets_upload_start` | **`filename`**, **`total_size`** | `upload_id`, `object_key`, `chunk_size`, `part_urls`. Send the file to these URLs with `PUT` |
| `nolang_assets_upload_finish` | **`upload_id`**, **`object_key`**, **`filename`**, `name`, `speaker_num`, `language` | The asset's `id`, and a `job_id` if it still needs processing |
| `nolang_assets_upload_status` | **`job_id`** | `queued`, `running`, `succeeded` or `failed` |
| `nolang_transcribe` | **`speech_file_ids`** (up to 4), `language`, `seconds` | `status`; when `ready`, a `brief` with the timed transcript |

Uploading needs a client that can send a file over HTTP. In other clients, the user uploads the file on the NoLang website, and `nolang_assets_search` with `scope=mine` finds it.

### Account

| Tool | Inputs | Output |
|---|---|---|
| `nolang_account` | None | Email, language, plan, remaining credits, the number of videos that can be made at the same time, and whether a video can be made now |

## Checking progress

Making a video takes a few minutes. The tools return at once instead of waiting.

1. `nolang_draft_submit`, `nolang_make_video` and `nolang_edit_video` return `stage: accepted` with a `watch_url`. Give this link to the user right away: the video can be played while it is still being made.
2. Call `nolang_video_status` about every 30 seconds. The state is `running`, `completed`, `failed` or `expired`.
3. When it is `completed`, `download_url` has the MP4.

If `stage` is `in_progress`, the same request is still being accepted. Wait a little and send it again unchanged. `nolang_make_video` with the same `idempotency_key` does not create a second video for 24 hours.

## Errors

When a tool cannot do what was asked, the result has `isError: true` and explains the reason. Most errors carry these fields:

| Field | Meaning |
|---|---|
| `error_code` | A stable code |
| `error` | The reason in English |
| `tell_user` | A message to show to the user as it is, when the user can solve the problem |

| `error_code` | Meaning | What to do |
|---|---|---|
| `TERMS_AGREEMENT_REQUIRED` | The user has not agreed to the terms | Show the link in the result |
| `INSUFFICIENT_CREDIT` | Not enough credits | Show `tell_user` |
| `PLAN_UPGRADE_REQUIRED` | The option is not part of the user's plan | Show `tell_user`, or leave the option out |
| `CONCURRENT_GENERATION_LIMIT` | Too many videos are being made at the same time | Wait until one is finished |
| `AGENT_TOOL_RATE_LIMITED` | Too many calls | Wait for `retry_after_s` seconds |
| `NOT_FOUND` | No such video, asset or character for this user | Check the id |
| `DRAFT_REJECTED` | The draft has problems that must be fixed | Fix the listed `defects` and submit again |

When an input is missing or has the wrong form, the result has only `error`, which names the input.

An expired or missing token returns HTTP 401 with a `WWW-Authenticate` header.

## Limits

| | Limit per user |
|---|---|
| All requests | 600 per minute |
| `nolang_draft_submit` and `nolang_make_video` together | 10 per minute |
| `nolang_transcribe` | 20 per minute |
| `nolang_assets_search` and `nolang_templates` together | 120 per minute |
| `nolang_draft_check` and `nolang_draft_pull` together | 120 per minute |
| `nolang_draft_continue` | 120 per minute |
| Upload start and finish together | 120 per minute |
| Videos being made at the same time | 2 on Free and Standard, 5 on Premium |

## Account and plan

A NoLang account is required. Videos use the user's own NoLang plan. The Free plan includes up to 3 videos; paid plans have monthly credits. Some options, such as AI video clips, 1080p output and moving real avatars, need a paid plan. See [Pricing](https://no-lang.com/en/pricing).

## Support and policies

- [Help and contact](https://no-lang.com/en/faq)
- [Privacy Policy](https://no-lang.com/en/privacy-policy)
- [Terms of Service](https://no-lang.com/en/terms)
