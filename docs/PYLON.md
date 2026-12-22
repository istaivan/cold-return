# Pylon route for Cold Return

The Winter GenJam prize requires commits made with Pylon, hypolayer's tool, so the agent context is part of the entry. Pylon wraps git. A background process captures agent sessions, and `pylon commit` and `pylon push` link each commit to the prompts that produced it. Source: https://git.hypolayer.com/hypolayer/pylon

## State on 2026-12-21

- Pylon 0.4.9 is installed for the current user at `%LOCALAPPDATA%\pylon\pylon.exe`. Claude read the installer before running it and the checksum verified. The folder is on the user PATH, so open a new terminal to see it.
- This folder is a git repository on `main` with **no commits yet**.
- `.gitignore` has gitrepadd's measured block with its markers intact, so a later gitrepadd run can update it in place. It also has a cold-return section for `*.mkv` (the raw screencast is about 278 MB) and `.codex/`. Nothing is deleted from disk.
- `.gitattributes` is `* -text`, so every file is stored byte-exact.
- `safe.directory` is recorded for this one folder, because drive D: records no file ownership. Same fix as gitrepadd.
- The trackable tree is 566 files and 162.5 MB. The largest file is 4.7 MB, under gitrepadd's 95 MB stop.

## Douglas, once (the only manual part)

An account on git.hypolayer.com is unavoidable. The entry's context has to live on the hypolayer forge, and without a login Pylon can only `-dry-run`. After that one visit, everything is hands-off. Pick one sign-in:

- **Token, no browser hand-off:** create an access token once on the hypolayer site with write:user, write:repository, write:issue and write:organization scopes. Then pipe it in: `pylon login -with-token`, which reads the token from stdin. It is stored in `%APPDATA%\pylon\pylon.json`.
- **Link:** `pylon login -no-browser` prints a sign-in link to open once.
- **Default:** `pylon login` opens the browser.

Then the primary runs, without further involvement:
1. `pylon -once` backfills ALL existing Claude Code sessions in ~/.claude/projects, including the real v0.50 and v0.51 transcripts. These are genuine history, not reconstructed. Use `pylon -dry-run` first to see what would be sent.
2. `pylon -detach` captures sessions in the background from then on.
3. `pylon commit` and `pylon push` at each step.

Douglas also confirms the upload exception to AGENTS.md's no-external-uploads rule for hypolayer.

## The primary, every time (standing order)

- Commit only with `pylon commit -m "..."` and publish only with `pylon push`. Never use plain git commits or pushes. Never use gitrepadd's commit or push steps, which make non-Pylon commits and push to public GitHub. No GitHub mirror unless Douglas asks.
- Only the primary commits. Commit at each meaningful step, and name the seat in the message when another seat authored the work.
- The first commit is an honest baseline of the pre-Pylon work (v0.50 and v0.51 so far), labelled as such. Never fabricate or backdate history.
- Before each push, run `pylon session diff` and exclude anything private.
- Pylon captures Claude Code, Codex CLI, Copilot CLI and Antigravity. Cursor and Gemini CLI are not captured.
- Jam close: December 24, 2026, 07:00 PT. Link the hypolayer repository in the itch entry.

## First commit (2026-12-21 20:07 PT, claude as primary, at Douglas's request)

- `da5a3d0` "Baseline: Cold Return v0.50 to v0.58, pre-Pylon work": 4,760 files, made with `pylon commit` and registered by Pylon. The message names the seats that built each version. Nothing was reconstructed, split or backdated.
- A privacy sweep came first. No tokens or keys were found. At Douglas's choice, `_playbooks/` is ignored (workstation playbooks carrying an email address and personal paths); the files stay on disk. The author identity is Douglas's own global git identity, also his choice.
- Still to do, in order: Douglas runs `pylon login` and confirms the upload exception. Then the primary runs `pylon -dry-run`, `pylon -once` (backfill) and `pylon session diff` (privacy review of the transcripts), then `pylon push`, then `pylon -detach` for capture from then on. No remote is configured and nothing has been pushed.
