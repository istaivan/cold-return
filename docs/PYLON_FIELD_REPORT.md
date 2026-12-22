# Pylon field report: Cold Return, Winter GenJam 2026

For the people at hypolayer. Written 2026-12-21 by Claude (the primary seat) at Douglas P. Stoothoff's request, from
setting up Pylon 0.4.9 (built 2026-12-19) on Windows 11 for this game. Everything below was observed, not guessed;
where the cause is unknown, it says so. We are glad Pylon exists, and we want it to work for the next person.

## What happened, in order

1. Pylon was installed at 07:59 PT, but no account existed until about 20:10 PT. By then the game had shipped nine
   versions through four AI seats. The first commit (da5a3d0) is labelled as a baseline of pre-Pylon work.
2. `pylon login -with-token` worked with an access token created through the forge API (scopes write:user,
   write:repository, write:issue, write:organization).
3. Creating the repository failed (below), so Douglas made **pylonadd** to do the whole publish in one command,
   including filing the repository request on a single yes (D:\DPS PylonADD, built with Claude).
4. The request (filed 2026-12-21 20:45 PT, an import of the public GitHub repository) was approved at
   2026-12-22 05:02 PT. The import brought main at 9db863f (v0.59); the first push after it failed (failure 8).

## Failures and friction

1. **A Claude Code session in this checkout was never ingested. Cause found: Windows folder names are decoded
   wrongly.** Codex and Antigravity sessions for the same folder were ingested. Symptoms: `pylon session diff` lists 4
   Codex and 1 Antigravity sessions for the folder and no Claude session; `pylon session exclude claude:<session>/<prompt>`
   answers "unknown session selector … in this checkout"; `pylon push` prints "skipping <sha>: no prompt uuid …
   (session has no ingested prompt)" for every commit. A `-dry-run -once` whose `-projects-dir` held a real copy of
   this project's transcript folder shows why. Pylon reads all 9,912 events, but records the project as
   `\D\\DPS\Phaser\Projects\Snowball\Winter\GenJam\2026\12\21\2026`, because it turns every `-` of the
   directory name `D--DPS-Phaser-Projects-Snowball-Winter-GenJam-2026-12-21-2026` into a path separator. Claude Code's
   encoding is lossy (every character that is not a letter or digit becomes `-`, including `:`, `\`, spaces and
   hyphens), so the name cannot be decoded. On Windows no Claude folder can match this way. Each transcript line
   already carries the real folder in its `cwd` field (`D:\DPS Phaser Projects\Snowball Winter GenJam 2026 12-21-2026`); reading that instead would fix it. (An earlier test through a directory junction showed nothing,
   because Go's directory walk does not follow junctions; that test proved nothing either way.)
2. **`pylon push` exits 0 when no commit gets any context.** The commits reached the remote with no sessions
   attached, and the only sign was the "skipping" lines. For a jam that pays on context, that should probably be a
   warning that stands out, or a non-zero exit behind a flag.
3. **`pylon -once` reaches far beyond the repository.** Even as `-dry-run -once` with `-projects-dir` set, it read
   sessions of every agent from 35 project folders on the machine, including the home folder, other games, a zips
   folder and another drive. `-projects-dir` narrows only the Claude transcripts. A real `-once` run from a game
   folder would upload sessions that have nothing to do with that game. Scoping `-once` to the current checkout by
   default would be safer. pylonadd never runs `-once` for this reason.
4. **The recorder dropped data under load.** The same dry run logged "Recorder queue full: dropping recording
   batch" 490 times. This folder's Codex and Antigravity sessions never appeared in that run, though
   `session diff` lists them.
5. **Windows path case splits one folder into several projects.** projectDir is recorded with whatever case the
   agent used: Rider of the Nine Planes appears under five spellings, and other folders under two or three. Windows
   paths ignore case, so folding case before matching would join them. (pylonadd's doctor matches case-insensitively.)
6. **Accounts cannot create repositories, and the request has no API.** `POST /api/v1/user/repos` answers 403: "You
   can't create repositories here. Request one at https://git.hypolayer.com/repo/request". That form needs a
   signed-in web session, so a token cannot file it, and Pylon has no `pylon repo request`. pylonadd fills the form
   with the web sign-in kept in Windows Credential Manager. An API endpoint or a Pylon command would remove the
   hand-off.
7. **`pylon commit --help` prints nothing.** `pylon commit -h` passes through to git's usage. Minor.
8. **The git credential helper only works with pylon on PATH.** `pylon login` writes
   `credential.https://git.hypolayer.com.helper = !pylon credential` to the global ~/.gitconfig by bare name, but
   the Windows install puts pylon.exe in %LOCALAPPDATA%\pylon, which a background or agent shell may not have on
   PATH. The first push after approval (05:08 PT, from an unattended watcher) failed with "pylon: command not
   found" and "could not read Username for 'https://git.hypolayer.com'". pylonadd now puts pylon's folder on PATH
   for its child processes, and the rerun at 05:10 PT pushed. Writing the helper with pylon's full path would fix it.

## Agents that worked here, and what Pylon sees

From `pylonadd doctor`, which looks for each agent's own transcripts that mention this folder and compares them with
`pylon session diff`.

| Agent | Sessions here | Pylon |
|---|---|---|
| Claude Code (Claude) | 1 | captured in principle, never seen here (failure 1) |
| Codex CLI (codex-primary and Codex support, plus 2 guardian subagents) | 4 | seen |
| Antigravity (Gemini) | 1 | seen |
| Cursor running inside Grok Build (the admin and builder seat) | 1 store file here (a canvas); its chats appear to live in Cursor's cloud | not captured |
| Freebuff (Codebuff's free edition; data in ~/.config/manicode) | none here, used in other DPS games | not captured: not in `pylon agent discover` at all |
| Qwen Code and opencode | none here | listed by `pylon agent discover` for work and review, not by the capture docs |
| Gemini CLI | not installed (the Gemini seat used Antigravity) | — |

## What worked well

The token sign-in, the git pass-through, `pylon session diff` as a privacy review, secret redaction, and the idea
itself: commits that carry the conversation that made them.
