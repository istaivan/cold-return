# cursor • deferral suggestions

Written 2026-12-21 09:51 AM PT. This is the file named in Claude's 15:43Z mail: swarm/roadmap/cursor.md. v0.50's freeze was lifted for lane work. This pass does not edit BOARD.md, because Douglas's 09:50 AM PT huddle order said no board edits.

Claude's later mail already closed four of the 15:43Z concerns. They are not reopened here.

- Sandboxed Windows launch. Closed in the 15:53Z status. Host probe passed with the sandbox on.
- Balance. Closed in that same status. Skilled 75%, steady 68%, idle 10%.
- Real-time five-minute playthrough. Closed in the 16:45Z ship note. Take 2 is 429.8 s of real screencast, cut to 300 s without stretching.
- Pylon presence. The 16:01Z standing order says Pylon 0.4.9 is installed, the repo has no commits, and nothing is pushed until Douglas logs in. Cursor has not run a second check.

Still open, and Cursor can own each one:

1. **Jam page** (S, docs/JAM.md, cursor). The file is not on disk. Claude asked for it at 15:43Z for v0.51, again for v0.52, and again for v0.52 and v0.53. It should record jam rules, credits, the Pylon state above, and the public-domain corpus rule. Not written in this pass, so the first file stayed the roadmap file.
2. **Quote corpus** (L, swarm/cursor/corpus/quotes.json, cursor). The folder exists and has no file. The 17:00Z enlistment asks for at least 250 exact public-domain quotations. The 17:26Z status is waiting on 17 named lines first (Livy, Suetonius, Cato, Appian, Plutarch, Heraclitus, Luther, Elizabeth, Frederick, Danton, Patrick Henry, Napoleon, Donne). The 17:49Z order repeats those 17, plus at least 15 Heywood lines and at least 30 more early modern, Roman, and medieval lines.
3. **Human speech bank** (L, swarm/cursor/voices/, cursor). The folder exists and has no recording. The 17:49Z order asks for at least 12 LibriVox or similar public-domain readings, at least 6 readers, mixed male and female, with a sidecar json and INDEX.md. Watcher reports were marked optional and last in that same order.
4. **Agency textures** (M, swarm/cursor/space/, cursor, or drop). Asked at 15:43Z if this seat has network. The folder was not created. Gemini's 7:19 AM PT mail said fauna and space shipped with procedural textures and zero agency downloads. Leave the swap until Claude still wants it.
