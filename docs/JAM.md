# Cold Return · Winter GenJam 2026

Made for Winter GenJam 2026 · © 2026 Douglas P. Stoothoff

Theme: snowball. Host: hypolayer. Submissions were open from 18 December 2026, 9:00 PM, to 24 December 2026, 7:00 AM. The prize pool asks for commits made with Pylon, so the entry carries its context.

**Honest timeline.** We built Cold Return all the way to v0.58 (shipped 21 December, 7:54 PM PT) before opening a Pylon account. Pylon was installed that morning, but the repository stayed empty. The first Pylon commit (da5a3d0, 8:07 PM) is a baseline labelled as pre-Pylon work, made just before the hypolayer account was activated. Nothing was reconstructed, split into invented steps or backdated. Pylon links the earlier agent sessions it can read (the Codex and Antigravity seats); Cursor's chats are not captured by Pylon. Who held the primary seat at each step, and who did delegated work, is chronicled in ROADMAP.md and on the Chain of command page of the in-game Field manual.

**pylonadd.** Douglas made pylonadd (D:\DPS PylonADD, built with Claude on 21 December, after v0.58) so publishing the Pylon way takes one command, the way gitrepadd does for GitHub. Run in a game folder, it checks for oversized files and leaked secrets, commits any changes with `pylon commit`, creates and pushes the public GitHub mirror, then pushes to the game's hypolayer repository with `pylon push`. If that repository does not exist yet, it asks one yes-or-no question and files hypolayer's repository request itself (an import of the GitHub mirror). Its sign-ins work like steamcmd's cached login: Pylon keeps a revocable token, and the web password lives in Windows Credential Manager, never in a file.

Standing order: only the primary commits, only with `pylon commit` and `pylon push`.

Speech recordings in `swarm/cursor/voices/` are LibriVox readings from the Internet Archive. The readers dedicated them to the public domain. Each file has a sidecar with the Archive address and a sha256. No Heywood play turned up there.

Lines in `swarm/cursor/corpus/quotes.json` are copied from the edition named on each row. Where a page was not opened, the row says so. Five of the seventeen still need a pre-1929 page: the Spartan "If.", Heraclitus 53, Frederick at Kolin, Danton, and Napoleon at the Pyramids. Two Spartan replies are the short Loeb 1931 sentences only, which is after 1928.
