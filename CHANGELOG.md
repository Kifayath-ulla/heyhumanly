# Changelog

## 0.1.38 — 2026-12-08

- A rewrite that drops or changes a number you typed ("12/3" → "December 3", or "i cant make the 3pm" dropped) falls back to your text.
- An answer that turns your "my password" into "your password" ("To reset your password, click…") falls back to your text.
- A statement turned into a question ("…under /team/notes/2024?") falls back to your text when you asked nothing.

## 0.1.37 — 2026-11-30

- "should i follow up?" handed to the reader as "would you mind following up?" falls back to your text.

## 0.1.36 — 2026-11-30

- A typo you quote ("it says 'recieve'") stays as you typed it, so a rewrite no longer reads "'receive' instead of 'receive'".
- A rewrite that turns your "should i follow up?" into "should you reach out?" falls back to your text. "Can I get an update?" → "Could you provide an update?" still goes through.
- A link the model edited ("/doesnt-load" → "/doesn't-load") goes back to yours.
- Replies such as "Thank you for letting me know…" and "I'd be happy to explain… Would you like to know more…?" fall back to your text.

## 0.1.35 — 2026-11-30

- Fix only adds the missing apostrophe in "theres", "thats", "doesnt", "didnt", "isnt" and similar, without touching links, names like "Arent Fox", or a negation the rewrite moved into a word ("was unable").
- An invented request the model wraps in backticks no longer skips the rewrite checks.
- Not notarized by Apple.

## 0.1.34 — 2026-11-30

- A rewrite that adds "Could you please clarify…?" or "…confirm…?" to a message with no question falls back to your text.
- Not notarized by Apple.

## 0.1.33 — 2026-11-30

- A rewrite that asks you for "more details", or answers "is it ok if…?" with "Why not…?", falls back to your text.
- Not notarized by Apple.

## 0.1.32 — 2026-11-30

- Answers to "does the contract cover…"-style questions, rewrites that make your "im confused…" about the reader, "What do you need help with?" replies and echoed instructions fall back to your text.
- Not notarized by Apple.

## 0.1.31 — 2026-11-30

- A rewrite that answers your question by asking you one back ("Why not share what you're trying to achieve?") falls back to your text.
- Not notarized by Apple.

## 0.1.30 — 2026-11-29

- Friendly no longer lets an explanation replace your question when it contains a ", which can…" clause.
- Not notarized by Apple.

## 0.1.29 — 2026-11-29

- Professional no longer answers "r u free…?" with "I'd be available…", even when the model adds a follow-up request.
- Not notarized by Apple.

## 0.1.28 — 2026-11-29

- Questions and "lmk" requests no longer get answered instead of rewritten; the message falls back to safe spelling and grammar fixes.
- A rewrite no longer adds chat slang the writer did not type or spell out, including in Friendly.
- Professional no longer replaces your rewrite with a clarification reply ("Can you clarify what you mean?").
- Not notarized by Apple.

## 0.1.27 — 2026-11-28

- A possessive mid-sentence ("can u read its fine print?") no longer lets a model reply starting "It's fine, …" replace your message. "its fine" at the start of a sentence, also inside quotes, still keeps its rewrite.
- Not notarized by Apple.

## 0.1.26 — 2026-11-28

- Professional no longer throws away a good rewrite when the model only adds the apostrophe you left out ("its fine, no worries!" → "It's fine; no worries!").
- Not notarized by Apple.

## 0.1.25 — 2026-11-27

- Professional no longer answers your question instead of rewording it when the model rewords the word you asked about ("r u free for lunch?" → "I'm available for lunch."), even if it adds a new question after. Your own "I'm free after 3", moved first, still stays.
- Not notarized by Apple.

## 0.1.24 — 2026-11-27

- A rewrite that answers your message instead of rewording it falls back to your text with only the safe spelling and grammar fixes. This now also catches a rewrite that swaps who is speaking ("Im running late" → "You are running late"), answers your question ("r u free for lunch?" → "I'm free for lunch."), or thanks you for your compliment ("…nice job" → "Thank you for sharing your feedback…").
- Not notarized by Apple.

## 0.1.23 — 2026-11-27

- A rewrite that rewords your first or last phrase ("nice job" → "Well done!") keeps it, instead of dropping it as an added sentence. A sentence the model invents after it is still removed.
- Fix only no longer turns a statement into a question ("i need to review them first" → "…first?"). Adding the "?" a question was missing ("is it ready" → "is it ready?") still works.
- Not notarized by Apple.

## 0.1.22 — 2026-11-27

- The welcome window's "Allow Accessibility…" no longer opens System Settings on top of the macOS prompt, where the list had no HeyHumanly row yet. The prompt stays in front; its Open System Settings adds the row. While HeyHumanly waits for the switch, an "Open Accessibility settings" link and Copy instead stay available.
- Not notarized by Apple.

## 0.1.21 — 2026-11-27

- After an update, the Mac app no longer loses Accessibility silently. If macOS dropped it (the switch in System Settings can still look on), the panel says access is missing and offers **Fix access**. That resets only HeyHumanly's own entry, asks macOS again and opens the list. Access comes back without a relaunch. The copied text is no longer rewritten in its place unless you ask, or you chose "Copy instead".
- The "⌃⌥Space is also a macOS shortcut" warning only shows when that shortcut can actually switch input sources (two or more keyboard sources).
- Friendly no longer adds a question or proposal you never made ("How about grabbing a coffee together?"). Your own question stays, even reworded. Mac, Chrome and online.
- A "Sure," the model put before a scrap of your message no longer drops the rest of it.
- Not notarized by Apple.

## 0.1.20 — 2026-11-27

- A rewrite that drops your request falls back to your text with the safe fixes: "…without running tests. pls fix asap" can't lose "pls fix asap". Mac, Chrome and online.
- Professional uses proper capitalisation, even for an all-lowercase message. Other styles keep your lowercase.
- A leading "Sure," the model adds no longer throws the rewrite away: "Sure, could you please send me the report…" becomes "Could you please send me the report…". A real answer to your question still falls back, and a lowercase command like "npm install" keeps its case.
- Not notarized by Apple.

## 0.1.19 — 2026-11-26

- Fix only no longer flips your meaning: "I has finished" can't come back as "I haven't finished". A rewrite that adds or drops a "not", "no" or "never" is rejected and your text gets only the safe fixes. Mac, Chrome and online.
- Fix only keeps every word and every bit of slang: "hey r u coming" no longer loses "r", and "ngl" can't turn into "ngg".
- "Their going to announce it" becomes "They're going to announce it". "I worry about their going to work sick" stays as written.
- A trailing "tbh", "lol" or "rn" the model split into its own sentence goes back where you put it: "…shipping it tbh." instead of "…shipping it. tbh." A question mark before it is kept.
- Not notarized by Apple.

## 0.1.18 — 2026-11-26

- "I don't not think" is gone: when the model spells out "do not", the spelling fix no longer adds a "don't" next to it. A "don't" the model actually dropped is still restored. Mac, Chrome and online.
- Fix only rejects a word swapped for a different one ("Great work" → "Great job") and keeps your text with the safe fixes. Real corrections like "the files is" → "the files are" and "I seen" → "I saw" still go through.
- "It's okay, let's try this again." is caught as a reply to your message, but your own "It's okay" stays.
- Your request survives being reworded ("can u look?" → "Could you please assist?"). A question the model makes up ("What time works for you?") is removed.
- The online allowance counts the per-network cap: on a shared network that used it up, the app shows 0 left instead of 10 of 10.
- On the Mac, an all-lowercase message keeps its "i" lowercase, the same as in Chrome.
- Not notarized by Apple.

## 0.1.17 — 2026-11-26

- Professional no longer drops your own request once it spells out your slang: "sry, cant make it tmrw cuz im sick, lmk if thats ok" now keeps "Let me know if that is okay." Mac, Chrome and online.
- Not notarized by Apple.

## 0.1.16 — 2026-11-26

- Professional now rewrites casual text professionally online and in Chrome: "hey can u send me the report asap, we was late" becomes "Could you please send me the report as soon as possible? We were late." It used to keep the casual wording.
- Slang you typed (sry, cuz, ppl, msg, tmrw, nvm, lmk) stays as written outside Professional, and Professional may spell out your own "cuz", "sry" or "Yep" without the rewrite being thrown away.
- More replies caught: "Sorry to hear that! What's your question?" and replies hidden behind "Here is a shorter version." fall back to your text with the safe fixes.
- Not notarized by Apple.

## 0.1.15 — 2026-11-26

- Rewrites no longer answer your message instead of rewriting it ("thx for the help" no longer becomes "No problem at all!", "Can you send it?" no longer becomes "Sure, I can send it."). In every style, Friendly too, the panel falls back to your text with the safe spelling and grammar fixes. Mac, Chrome and online.
- No invented apologies: "we was late" no longer becomes "We apologize for the delay." outside Friendly, and chatbot lines like "Here's a friendlier version:" or "Let me know if you need any help" are caught anywhere in the rewrite.
- Not notarized by Apple.

## 0.1.14 — 2026-11-26

- Rewrites no longer make things up: a cause you never gave ("late due to a bug") falls back to the safe spelling and grammar fixes, and a sentence the model adds that has nothing to do with your text ("I apologize for any confusion.") is removed. Friendly may still add warmth. Mac, Chrome and online.
- Not notarized by Apple.

## 0.1.13 — 2026-11-26

- Fix only keeps every word you wrote: if the model drops part of your text, the panel shows only the safe spelling and grammar fixes instead (Mac, Chrome and online).
- Lowercase messages stay lowercase in every style on the Mac, not just Fix only and Polish.
- "I should of course check" is kept when the model misreads it as "I should have checked".
- Not notarized by Apple.

## 0.1.12 — 2026-11-26

- Grammar slips that small local models leave in are now always fixed: "I has", "we was", "their is", "should of", "he don't" (Mac, Chrome and online).
- Slang you typed stays as you wrote it: "thx", "u", "idk", "btw" and similar are no longer spelled out, except in Professional.
- Not notarized by Apple.

## 0.1.11 — 2026-11-26

Redesign: one shortcut, one small panel.

- Select text in any app and press ⌃⌥Space. A small panel opens next to the text with the rewrite as a word diff. Enter replaces it, ⌘Z undoes, Esc closes, ⌘C copies.
- Five styles: Fix only, Polish, Shorter, Friendly, Professional. Switch with Tab or ⌘1–⌘5; ⌘/ shows why each change was made; ⌘R tries again.
- The app lives in the menu bar only. Settings has three tabs: General, Engine and Privacy.
- A three-step welcome lets you try the panel on a sample before granting any permission. Without Accessibility, ⌃⌥Space rewrites the clipboard instead.
- Removed the dashboard, Insights, review cards, history, dictionary and exercises. Checking as you type is now an opt-in Labs setting.
- Settings from earlier versions are kept when you upgrade.
- Chrome extension: Alt+Shift+H opens the same panel next to your selection with the same five styles; Enter replaces, Tab or 1–5 switches style. The toolbar popup has the five styles too.
- Not notarized by Apple.

## 0.1.10 — 2026-11-26

- Settings → Local AI lists only models that can write. If an embedding model such as `all-minilm` is still saved, the status turns orange and asks you to pick another model, instead of coaching failing.
- Not notarized by Apple.

## 0.1.9 — 2026-11-26

- A message typed all in lowercase stays lowercase after Rephrase (Mac and Chrome).
- Settings → "On this Mac (Ollama)" switches to a model you actually have installed, and says so if Ollama can't be reached or has no writing model.
- Embedding models are never picked for coaching; `mistral` and `mistral:latest` count as the same model.
- Ollama status dots turn red as soon as a coaching finds Ollama stopped, and green again once it's back.
- Not notarized by Apple.

## 0.1.8 — 2026-11-25

- Chrome extension: no longer hangs on "Tightening…" when Chrome never answers whether its built-in model is available; after 2 seconds it uses Ollama instead.
- Online coaching works the first time after the app has been idle (each coaching uses a fresh connection).
- Rephrase fixes clear misspellings ("realy", "alot") while keeping your slang and casing, and names the words it cut instead of saying "Nothing to change".
- First launch says "Welcome", shows the free daily count, and says where your text goes for each engine.
- Settings shows "Check as I type" as off while the engine isn't on this Mac.
- Not notarized by Apple.

## 0.1.7 — 2026-11-25

- Free online coaching now follows the style you pick: Friendly makes text warmer, and Fix only corrects mistakes without cutting or rephrasing.
- Rewrites keep your own opening words and quotes; only labels the model adds (like "Rewrite:") are removed.
- Not notarized by Apple.

## 0.1.6 — 2026-11-23

- Try coaching right away: the coach window works with no Ollama, no API key and no Accessibility permission.
- Engines: Apple's on-device model (macOS 26, Apple Intelligence), free online coaching (asks first; 10 a day), in-app offline coaching (downloads a private Ollama and a model; works with Wi-Fi off), or your own Ollama. Settings › Coaching.
- Accessibility is now the last, optional onboarding step ("Coach in other apps").

## 0.1.5 (2026-11-19)

- Settings › Chrome extension › **Allow**: one button lets the Chrome extension use your local Ollama, without Terminal. The setting is kept after a restart, and Ollama restarts once.
- Not notarized by Apple.

## 0.1.4 (2026-11-18)

- New Chrome extension (`HeyHumanly-Chrome-0.1.4.zip`, see heyhumanly.com/extension).
- New checks: wordy phrases, passive voice and repeated sentence openers, plus readability grade and reading time. Adapted from [Lexicon](https://github.com/AashishH15/Lexicon) (MIT); see `THIRD_PARTY_NOTICES.md`.
- Light by default, redesigned in a Lexicon-inspired paper style (serif headlines, mono labels). Richer research notes.
- Not notarized by Apple.

## 0.1.3 (2026-11-17)

- Keeps your tone: casual stays casual; only filler, repeats and extra words are trimmed.
- Research notes with sources on tips. Fixed contrast bugs and the timeout with thinking models (gemma4); works with any Ollama model.
- New dark design and icon. Not notarized by Apple.

## 0.1.2 (2026-11-17)

- Graphite and silver design, new icon, light and dark website. Not notarized by Apple.

## 0.1.1 (2026-11-17)

- App recoloured from blue to the logo's forest green, sage and cream (light and dark).
- Website redesigned. Still not notarized by Apple; Intel build untested.

## 0.1.0 (2026-11-17): first public release

- Free, open-source (MIT) Mac app. Universal DMG (Apple silicon tested; Intel build included but untested).
- Local writing coach: marks mistakes as you type, teaches the rule, tone and translation rewrites, review cards.
- New: in-app setup for the local model. Start Ollama, download the model with progress and retry, then try an example.
- Default model is chosen by memory: `qwen2.5:7b` on 12 GB+ Macs, `qwen2.5:3b` otherwise.
- Known: not notarized by Apple; Intel build untested; no automatic update check; Slack shows the dot but no underlines.

## 2026-11-17

### Teaching
- New built-in rule book: exact one-line rules, memory tricks and practice sentences for about 60 common mistakes. Explanations no longer come from the model, so they are instant and never invented.
- Lessons now end with practice on a new sentence ("Same rule, new sentence"), and the summary lists the rules you practised.
- A sentence that was largely rewritten is taught as one idea instead of as diff fragments.

### Accuracy
- Meaning guard: model changes that swap in a different word, alter slang or shorthand, or only restyle (contractions, "5pm") are reverted before anything is shown.
- Word-by-word pairing only happens for related words, so nonsense pairs like "to → affect" are gone.

### Fixed
- Crash when a lesson was closed, or when Undo was pressed in the lesson summary.
- Garbled text in the next lesson step after "Use it" (the app reacted to its own paste and shifted positions twice).
- "Use this" failing with "The text changed" after a single fix had been accepted.
- Lesson card cut off at the bottom; mode switch clipped on the right; summary buttons clipped.
- The dot overlapping an open suggestion card; panel left open with no Undo after "Fix mistakes only".
- Double space left behind when a word was removed during a lesson.

### Added
- New leaf icon (Dock, menu bar, window).
- First-run tour (skippable, replay from Settings).
- `esc` closes a card, lesson or panel. Dismissed suggestions are remembered; "Add to dictionary" on spelling cards.
- Menu-bar pause (one hour) and on/off switch.
- Settings: what clicking the dot does, typing pause, mistakes only vs. wording ideas, forget dismissals.
