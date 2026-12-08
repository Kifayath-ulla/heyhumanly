/* HeyHumanly core: tone-keeping rewrite via a local Ollama model, plus rule-based habit detection.
 * Wordy-phrase list, passive-voice check, repeated-opener check and the Flesch-Kincaid formula are adapted from
 * Lexicon by Aashish Harishchandre (https://github.com/AashishH15/Lexicon, MIT License). */
(function (root) {
  'use strict';
  const DEFAULTS = { endpoint: 'http://localhost:11434', model: '', goal: 'sameTone', engine: 'auto' };

  // ---------- helpers ----------
  const words = (s) => s.split(/[^\p{L}\p{N}']+/u).filter(Boolean).map((w) => w.toLowerCase());
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const find = (re, text) => { const out = []; let m; const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); while ((m = g.exec(text))) { out.push(m[0]); if (m[0] === '') g.lastIndex++; } return out; };
  const uniq = (arr) => { const seen = new Set(); return arr.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const list = (items) => uniq(items.map((s) => s.replace(/^[ ,.]+|[ ,.]+$/g, ''))).slice(0, 4).map((s) => '“' + s + '”').join(', ');

  // ---------- register ----------
  const SLANG = /(?<![\w.])(yo|gang|bro|bruh|dude|lol|lmao|haha+|gonna|wanna|gotta|ya|u|ur|idk|tbh|omg|nah|yeah|yep|hey|hmm|bet|fr|rn|btw|sup|what's up|whats up)(?!\w|\.\w)/gi;
  // One signal (a "hey", an emoji, a lowercase start) is enough for a short message; longer text needs two.
  function isCasual(text) {
    const startsLower = /^\p{Ll}/u.test(text.trim());
    const emoji = /\p{Extended_Pictographic}/u.test(text);
    const signals = (text.match(SLANG) || []).length + (startsLower ? 1 : 0) + (emoji ? 1 : 0);
    return signals >= (words(text).length <= 15 ? 1 : 2);
  }

  // ---------- research notes (only for tips with a real, checkable source) ----------
  const EV = {
    concise: { note: 'In a study of web readers, cutting the word count made text measurably easier to use (about 58% better in Nielsen Norman Group’s test), because most people skim instead of reading every word.', name: 'Nielsen Norman Group', url: 'https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web' },
    plain: { note: 'Text that is easy to read makes readers judge the writer as more intelligent. Hard-to-process wording does the opposite.', name: 'Oppenheimer, 2006, Applied Cognitive Psychology', url: 'https://doi.org/10.1002/acp.1178' },
    hedge: { note: 'In studies of speech style, hedges lowered how authoritative a speaker seemed, though not how likable they seemed. Effects on persuasion were mixed.', name: 'Hosman, hedges and hesitations', url: 'https://aquila.usm.edu/fac_pubs/16291' },
    scan: { note: 'Nielsen Norman Group found 79% of users scan new pages and only 16% read word by word. Evidence on the best order for news-style text is mixed.', name: 'Nielsen Norman Group', url: 'https://www.nngroup.com/alertbox/9710a.html' },
  };
  const EVIDENCE = { 'Filler': EV.concise, 'Repetition': EV.concise, 'Wordy phrases': EV.concise, 'Vague wording': EV.plain, 'Too much in one sentence': EV.plain, 'Hedging': EV.hedge, 'Buried the point': EV.scan };
  const TIPS = {
    'Filler': 'Pause silently instead of saying “um” or “you know”. A pause sounds confident.',
    'Hedging': 'Say it plainly, or name the condition: “If the design isn’t fixed by Thursday, we push.”',
    'Vague wording': 'Replace “thing” with the noun you’d use if someone asked “which one?”.',
    'Too much in one sentence': 'One idea per sentence. Start a new one whenever the subject changes.',
    'Repetition': 'Say it once, in the strongest place.',
    'Buried the point': 'Before you write or speak, finish the sentence “What I need from you is…” and start with that.',
    'Wordy phrases': 'Reach for the short word: “to” beats “in order to”, “because” beats “due to the fact that”.',
    'Passive voice': 'Put who does the action first: “Priya reviewed it”, not “it was reviewed”.',
    'Repeated openers': 'Start the next sentence with a different word or fold two sentences together.',
  };
  const CUTS = new Set(['Filler', 'Vague wording', 'Repetition', 'Wordy phrases']);
  const occurs = (phrase, text) => phrase ? find(new RegExp('(?<![\\p{L}\\p{N}])' + esc(phrase).replace(/ +/g, '[^\\p{L}\\p{N}]+') + '(?![\\p{L}\\p{N}])', 'iu'), text).length : 0;
  // A "cut" card is only true if the rewrite has fewer copies of the phrase than the original.
  function confirmed(m, original, rewrite) {
    if (!CUTS.has(m.habit) || rewrite === original) return m;
    const gone = (p) => occurs(p, rewrite) < occurs(p, original);
    const left = [m.before].concat(m.also).filter(gone);
    if (!left.length) return null;
    if (left[0] !== m.before) {
      const w = WORDY.find(([p]) => p === left[0].toLowerCase());
      m.after = m.habit === 'Wordy phrases' && w ? w[1][0] : '';
    }
    m.before = left[0]; m.also = left.slice(1);
    return m;
  }

  // ---------- prose quality (adapted from Lexicon) ----------
  const WORDY = [
    ['at the end of the day', ['ultimately', 'finally']], ['in order to', ['to']], ['due to the fact that', ['because']], ['in the event that', ['if']],
    ['in spite of the fact that', ['although', 'despite']], ['the reason why is that', ['because']], ['on a daily basis', ['daily']], ['on a weekly basis', ['weekly']],
    ['on a monthly basis', ['monthly']], ['by means of', ['by', 'via']], ['in the vicinity of', ['near', 'about']], ['until such time as', ['until']],
    ['all things considered', ['overall']], ['the bottom line is that', ['essentially']], ['in a nutshell', ['briefly', 'in short']], ['as a matter of fact', ['in fact']],
    ['the fact of the matter is', ['the truth is']], ['it goes without saying', ['clearly']], ['last but not least', ['finally']], ['but at the same time', ['however', 'yet']],
    ['each and every', ['each', 'every']], ['first and foremost', ['first']], ['at this point in time', ['now']], ['for the purpose of', ['for', 'to']],
    ['with regard to', ['about']], ['in the near future', ['soon']], ['a large number of', ['many']], ['has the ability to', ['can']], ['is able to', ['can']],
    ['in my opinion', ['']], ['needless to say', ['']],
  ];
  function wordyHits(text) {
    const out = [];
    for (const [phrase, reps] of WORDY) for (const m of find(new RegExp('\\b' + esc(phrase) + '\\b', 'i'), text)) out.push({ text: m, reps });
    return out;
  }
  const IRREGULAR = 'built|made|written|taken|broken|given|driven|known|shown|spoken|bought|caught|taught|thought|brought|kept|left|sent|lost|met|said|seen|told|understood|won|begun|chosen|drawn|eaten|fallen|forgotten|frozen|grown|hidden|held|led|meant|stolen|found|spent|sold';
  function passiveHits(text) {
    const re = new RegExp('\\b(am|is|are|was|were|be|been|being)\\s+(\\w+ed|' + IRREGULAR + ')\\b', 'gi');
    const out = []; let m;
    while ((m = re.exec(text))) {
      const after = text.slice(m.index + m[0].length), before = text.slice(Math.max(0, m.index - 15), m.index);
      const compound = /\b(being|been)\s+$/i.test(before), agent = /^\s+by\s+[a-z]+/i.test(after), stative = /^\s+(about|in|with|at|of|for|to)\b/i.test(after);
      if (stative && !compound && !agent) continue;
      out.push(m[0]);
    }
    return out;
  }
  function repeatedOpener(text) {
    const s = text.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean);
    if (s.length < 3) return null;
    const f = s.map((x) => (x.split(/\s+/)[0] || '').replace(/[^\p{L}]/gu, '').toLowerCase());
    for (let i = 0; i <= f.length - 3; i++) if (f[i] && f[i] === f[i + 1] && f[i] === f[i + 2]) return s[i].split(/\s+/)[0];
    return null;
  }
  function syllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length <= 3) return w ? 1 : 0;
    const v = w.match(/[aeiouy]+/g); let c = v ? v.length : 0;
    if (w.endsWith('e') && !w.endsWith('le') && c > 1) c--;
    return Math.max(1, c);
  }
  function readability(text) {
    const ws = text.trim().split(/\s+/).filter(Boolean);
    if (!ws.length) return { words: 0, grade: null, label: '-', readSeconds: 0 };
    const sentences = Math.max(1, (text.match(/[^.!?]+[.!?]+/g) || []).length);
    const syl = ws.reduce((a, w) => a + syllables(w), 0);
    const g = 0.39 * ws.length / sentences + 11.8 * syl / ws.length - 15.59;
    const label = g <= 12 ? 'Grade ' + Math.max(1, Math.round(g)) : g <= 16 ? 'College' : 'Graduate';
    return { words: ws.length, grade: g, label, readSeconds: Math.round(ws.length / 250 * 60) };
  }
  const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  // ---------- habit detection ----------
  function detect(original, rewrite, casual) {
    const out = [], wc = Math.max(1, words(original).length);
    const mv = (habit, before, after, why, also) => out.push({ habit, before, after: after || '', why, also: also || [] });

    // buried point
    const lead = (rewrite.split(/[.?!]/)[0] || '');
    const leadWords = new Set(words(lead).filter((w) => w.length > 3));
    if (!casual && leadWords.size) {
      let best = null, idx = 0;
      for (const clause of original.split(/[,;.?!]/)) {
        const at = original.indexOf(clause, idx); if (at >= 0) idx = at + clause.length;
        const cw = new Set(words(clause).filter((w) => w.length > 3)); if (!cw.size) continue;
        let hit = 0; cw.forEach((w) => { if (leadWords.has(w)) hit++; });
        const score = hit / leadWords.size;
        if (score > (best ? best.score : 0.5) && at >= 0) best = { score, start: at, text: clause.trim() };
      }
      if (best) {
        const before = original.slice(0, best.start).split(/\s+/).filter(Boolean).length;
        if (before / wc > 0.3 && before >= 12) mv('Buried the point', best.text.split(/\s+/).slice(0, 6).join(' '), lead.slice(0, 40),
          'Your main point doesn’t appear until word ' + (before + 1) + ' of ' + wc + '. Most people skim, so leading with the point is standard advice. The research on this is mixed, so treat it as a guideline: “' + lead.trim() + '”.');
      }
    }
    // too long
    for (const s of original.split(/[.?!]/)) {
      const n = words(s).length;
      if (n >= 32) { mv('Too much in one sentence', s.trim().split(/\s+/).slice(0, 6).join(' '), '', 'This sentence runs ' + n + ' words and carries several separate ideas joined by “and”, “but” and “so”. Each idea is easier to follow as its own sentence. Split it where the subject changes.'); break; }
    }
    // hedging (not in casual messages)
    const hedges = find(/\b(maybe|probably|perhaps|i think|i guess|i feel like|not sure|might|sort of|kind of)\b/i, original);
    if (hedges.length >= 3 && !casual) mv('Hedging', hedges[0], '', 'You hedged ' + hedges.length + ' times (' + list(hedges) + '). Each one can make you sound less sure of the point. If you’re unsure, say what you’d need to know; if you’re sure, say it plainly.', hedges.slice(1));
    // filler
    const fillers = find(/\b(um+|uh+|you know|basically|i mean|literally|so basically|kind of|sort of)\b|,\s*like,/i, original).map((s) => s.replace(/^[ ,]+|[ ,]+$/g, ''));
    if (fillers.length) mv('Filler', fillers[0], '', fillers.length + ' filler ' + (fillers.length === 1 ? 'phrase' : 'phrases') + ' in ' + wc + ' words (' + list(fillers) + '). They add no information, and the reader has to get through them to reach the point.', fillers.slice(1));
    // vague
    const vague = find(/\b(the |a |some )?(things?|stuff)\b( about| with| on)?( the)?( \w+)?/i, original);
    if (vague.length && !casual) mv('Vague wording', vague[0].trim(), '', '“' + vague[0].trim() + '” makes the reader guess what you mean. Name the actual thing (the plan, the design, the deadline) so nobody has to ask.');
    // repetition
    const w = words(original);
    if (w.length > 8) {
      const seen = {}; for (let i = 0; i < w.length - 2; i++) { const g = w.slice(i, i + 3).join(' '); seen[g] = (seen[g] || 0) + 1; }
      const rep = Object.entries(seen).find(([g, n]) => n >= 2 && !['i think we', 'you know the'].includes(g));
      if (rep) mv('Repetition', rep[0], '', '“' + rep[0] + '” appears ' + rep[1] + ' times. Say it once, in the strongest place.');
    }
    if (!casual) {
      const wh = wordyHits(original);
      if (wh.length) {
        const pairs = wh.slice(0, 3).map((h) => h.reps[0] ? '“' + h.text + '” → “' + h.reps[0] + '”' : '“' + h.text + '” (cut it)').join(', ');
        mv('Wordy phrases', wh[0].text, wh[0].reps[0] || '', wh.length + ' wordy ' + (wh.length === 1 ? 'phrase' : 'phrases') + ': ' + pairs + '. The short version says the same thing in fewer words.', wh.slice(1).map((h) => h.text));
      }
      const ps = passiveHits(original);
      if (ps.length >= 2) mv('Passive voice', ps[0], '', ps.length + ' passive constructions (' + list(ps) + '). Passive voice hides who does what. Name the doer first when it matters.', ps.slice(1));
      const op = repeatedOpener(original);
      if (op) mv('Repeated openers', op, '', 'Three sentences in a row start with “' + op + '”. Vary the start of one, or join two.');
    }
    const order = ['Buried the point', 'Too much in one sentence', 'Hedging', 'Filler', 'Wordy phrases', 'Vague wording', 'Repetition', 'Passive voice', 'Repeated openers'];
    return out.map((m) => confirmed(m, original, rewrite)).filter(Boolean).map((m) => { const e = EVIDENCE[m.habit]; return Object.assign(m, e ? { evidence: e.note, sourceName: e.name, sourceURL: e.url } : {}, { cuts: CUTS.has(m.habit), tip: TIPS[m.habit] || '' }); })
      .sort((a, b) => order.indexOf(a.habit) - order.indexOf(b.habit)).slice(0, 5);
  }

  // ---------- model ----------
  const GOALS = {
    sameTone: 'Edit as lightly as possible. When there is filler or repetition, aim for roughly 10 to 30 percent fewer words; if the text is already tight, return it nearly unchanged.',
    shorter: 'Make it as short as possible while keeping the writer’s voice, slang and every fact.',
    formal: 'The writer asked for a more formal register for this one message: make it polite and professional, still short.',
  };
  function buildPrompt(text, goal, casual) {
    return 'You are HeyHumanly, a writing coach that edits lightly. The text may be typed or transcribed speech.\n' +
      'Step 1: notice the writer’s register (slang, casual, blunt, warm, formal, emoji, lowercase). Keep it. Same energy, same slang, same contractions, same punctuation style. Never make the text more formal, polite or corporate than the writer made it' + (casual ? '. This one is casual: keep it casual' : '') + '.\n' +
      'Keep the writer’s capitalization and punctuation habits as they are (a message written in lowercase stays lowercase; a message with normal capitals keeps normal capitals; "!!" and "..." stay). Leave anything between backticks (`like this`) exactly as written. ' +
      'Step 2: make small cuts only. If a sentence runs past about 25 words, split it into shorter sentences using the writer’s own words. Remove filler and false starts (um, you know, basically, like, so basically), repeated words or ideas, and extra words that add nothing. Keep the original order of ideas unless a sentence is truly tangled. Also fix clear spelling mistakes ("realy" becomes "really", "alot" becomes "a lot"), but keep slang, abbreviations and casual spellings (rn, wanna, idk, u) and the capitalization exactly as written.\n' +
      'Never add new content. Keep every fact, name, number, plan and question, and never remove a place, person, time or object ("your house" stays "your house"). Also cut opening filler such as "So basically". If the writer asks something, it stays a question. If the writer is unsure ("I\'m not sure", "maybe"), keep that doubt; never drop it and never turn it into a decision. ' + (GOALS[goal] || GOALS.sameTone) + '\n' +
      'Reply with ONLY the edited text.\nText:\n' + text;
  }
  // Quick Fix styles from the Mac app's coach window; same text as WritingStyle.instruction and CoachService.streamRewrite.
  const STYLES = {
    fixOnly: 'Fix only real mistakes: spelling, grammar, verb forms, articles, punctuation and capitalization. Do not rephrase, reorder or replace words that are already correct, and do not change the tone (keep casual words like \'kinda\', \'hey\', \'asap\'). If nothing is wrong, return the text unchanged.',
    polish: 'Fix mistakes and make it read clearly and naturally, like a fluent native speaker wrote it. Keep the user\'s meaning, voice and roughly the same length. Do not add new ideas.',
    friendly: 'Rewrite it in a warm, friendly, casual tone suitable for chat. Keep the meaning and every fact. Do not add emojis or new ideas.',
    formal: 'Rewrite it as a clear, polite, professional message. Keep the meaning and every fact. Do not add greetings, sign-offs or ideas that were not there.',
  };
  /** The five styles in the order the Mac quick panel shows them (⌘1–⌘5); values are the goals the prompts and Worker accept. */
  const STYLE_LIST = [
    { goal: 'fixOnly', title: 'Fix only', blurb: 'Fixes real mistakes only.' },
    { goal: 'polish', title: 'Polish', blurb: 'Clear and natural, still sounds like you.' },
    { goal: 'shorter', title: 'Shorter', blurb: 'Shorter, same meaning.' },
    { goal: 'friendly', title: 'Friendly', blurb: 'Warm and casual for chat.' },
    { goal: 'formal', title: 'Professional', blurb: 'Polite and clear for work email.' },
  ];
  const promptFor = (text, goal, casual) => (STYLES[goal] ? buildStylePrompt(text, goal) : buildPrompt(text, goal, casual));
  function buildStylePrompt(text, style) {
    return 'You are HeyHumanly, a writing coach.\n' + (STYLES[style] || STYLES.fixOnly) + '\n' +
      'Correct obvious typos when the meaning makes the intended word clear (for example, "thung" becomes "thing"). Keep names, numbers, links, line breaks and technical terms exactly, and leave anything between backticks (`like this`) exactly as written. Never replace a vague word such as "thing", "stuff" or "it" with a more specific noun, and never swap a correct word for one with a different meaning.\n' +
      'If the writer repeats a phrase back to back ("I don\'t know, I don\'t know"), keep it once. Never introduce a repeated phrase.\n' +
      'Reply with ONLY the corrected text. No quotes, no labels, no notes.\nText:\n' + text;
  }
  // A label the model put before its answer ("Here is the edited text:"), not an opening like "Here is the plan:".
  const LABEL = /^(?:(?:here(?:'|’)?s|here is)\s+(?:the|your|a)\s+(?:[\w-]+\s+){0,3}(?:text|version|rewrite|message|draft|edit|sentences?|paragraphs?|email|reply|response)|(?:corrected|edited|rewritten|revised)(?:\s+text)?|rewrite)\s*:\s*/i;
  const QUOTED = /^["“].*["”]$/s;
  const letters = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  // Pass the original so wrapping quotes, or an opening the writer typed (even with corrected punctuation), are kept.
  function cleanRewrite(raw, original = '') {
    const o = letters(original || '');
    let s = (raw || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim(), m;
    // Strip a label the writer didn't type, or a copy of their opening the model put in front of it.
    const extra = (l, rest) => !o.startsWith(l) || (letters((rest.trim().match(LABEL) || [''])[0]) === l && !o.startsWith(l + l));
    while ((m = s.match(LABEL)) && extra(letters(m[0]), s.slice(m[0].length))) s = s.slice(m[0].length).trim();
    if (QUOTED.test(s) && !QUOTED.test((original || '').trim())) s = s.slice(1, -1).trim();
    return s;
  }
  // Same clean-ups as TextSafety.swift: code in backticks stays as written, known typos get the intended word.
  const TYPOS = { teh: 'the', hte: 'the', adn: 'and', nad: 'and', taht: 'that', thta: 'that', wiht: 'with', whit: 'with', becuase: 'because', becasue: 'because',
    recieve: 'receive', recieved: 'received', seperate: 'separate', definately: 'definitely', occured: 'occurred', untill: 'until', wich: 'which', thier: 'their',
    freind: 'friend', beleive: 'believe', tommorow: 'tomorrow', tomorow: 'tomorrow', alot: 'a lot', youre: 'you\'re', dont: 'don\'t',
    theres: 'there\'s', thats: 'that\'s', doesnt: 'doesn\'t', didnt: 'didn\'t', isnt: 'isn\'t', wasnt: 'wasn\'t', arent: 'aren\'t', werent: 'weren\'t', hasnt: 'hasn\'t', havent: 'haven\'t', couldnt: 'couldn\'t', shouldnt: 'shouldn\'t', wouldnt: 'wouldn\'t' };
  const CODE = /`[^`\n]+`/g;
  function restoreCode(original, rewrite) {
    const spans = original.match(CODE) || []; if (!spans.length) return rewrite;
    const target = rewrite.match(CODE) || []; if (target.length !== spans.length) return original;
    // Each rewrite span gets the closest original span, so reordered code keeps its own text.
    const unused = spans.slice();
    return rewrite.replace(CODE, (s) => {
      let best = 0;
      unused.forEach((o, k) => { if (editDistance(o, s) < editDistance(unused[best], s)) best = k; });
      return unused.splice(best, 1)[0];
    });
  }
  // A message typed all in lowercase stays lowercase, even if the model capitalised it (same as TextSafety.swift).
  // Professional is asked for proper capitalisation, so a lowercase message doesn't stay lowercase there.
  const caseFor = (goal) => (goal === 'formal' ? (original, rewrite) => rewrite : keepLowercase);
  function keepLowercase(original, rewrite) { return original === original.toLowerCase() && original !== original.toUpperCase() ? rewrite.toLowerCase() : rewrite; }
  function matchCase(word, like) { return like[0] && like[0] !== like[0].toLowerCase() ? (like.length > 1 && like === like.toUpperCase() ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1)) : word; }
  function editDistance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  const NEG_PREFIXES = ['un', 'in', 'im', 'dis', 'non'];
  // A typo in quotes is a mention ("it says 'recieve'"), not a mistake: it stays as typed (same as TextSafety.swift).
  const MENTION = /(?<![\p{L}\p{N}])(['"‘“])(\p{L}+)([.,!?]?['"’”])(?![\p{L}\p{N}])/gu;
  const quotes = (text) => [...text.matchAll(MENTION)].map((m) => [m.index, m.index + m[0].length]);
  const quoted = (spans, i) => spans.some(([a, b]) => i >= a && i < b);
  function keepMentions(original, rewrite) {
    const oq = [...original.matchAll(MENTION)].map((m) => m[2]), said = new Set(oq.map((w) => w.toLowerCase()));
    const typed = oq.filter((w) => TYPOS[w.toLowerCase()]);
    if (!typed.length) return rewrite;
    const rq = [...rewrite.matchAll(MENTION)], kept = new Set(rq.map((m) => m[2].toLowerCase()));
    // "Change 'recieve' to 'receive'" → "Use 'receive' instead of 'receive'": which quote was the typo is lost.
    if (typed.some((w) => said.has(TYPOS[w.toLowerCase()]) && !kept.has(w.toLowerCase()))) return original;
    const pool = typed.filter((w) => !said.has(TYPOS[w.toLowerCase()]));
    let out = '', at = 0;
    for (const m of rq) {
      const k = pool.findIndex((w) => TYPOS[w.toLowerCase()] === m[2].toLowerCase());
      if (k < 0) continue;
      const start = m.index + m[1].length;
      out += rewrite.slice(at, start) + pool.splice(k, 1)[0]; at = start + m[2].length;
    }
    return out + rewrite.slice(at);
  }
  // A link the model edited ("/doesnt-load" → "/doesn't-load") goes back to the writer's (same as TextSafety.swift).
  // A closing ")" stays only when balanced, as in /wiki/Mercury_(planet).
  const LINK = /\b(?:https?:\/\/|www\.)(?:[^\s<>"`()]|\([^\s<>"`()]*\))*(?:[^\s<>"'`.,!?;:()\]]|\([^\s<>"`()]*\))/gi;
  function keepLinks(original, rewrite) {
    const left = original.match(LINK) || [], got = rewrite.match(LINK) || [];
    if (!left.length || got.length !== left.length) return rewrite;
    // Links kept exactly stay, wherever the rewrite moved them; each edited one goes back to the closest unused original.
    const edited = got.map((l, i) => i).filter((i) => { const k = left.indexOf(got[i]); if (k < 0) return true; left.splice(k, 1); return false; });
    for (const i of edited) {
      const k = left.reduce((best, o, j) => (editDistance(o, got[i]) < editDistance(left[best], got[i]) ? j : best), 0);
      got[i] = left.splice(k, 1)[0];
    }
    let n = 0;
    return rewrite.replace(LINK, () => got[n++]);
  }
  function fixTypos(original, rewrite) {
    let out = keepMentions(original, keepLinks(original, rewrite));
    const had = new Set(words(original)), inOriginal = quotes(original);
    // The rewrite moved a negation into a word ("able" → "unable").
    const negated = words(rewrite).some((w) => !had.has(w) && NEG_PREFIXES.some((p) => w.startsWith(p) && had.has(w.slice(p.length))));
    for (const [typo, right] of Object.entries(TYPOS)) {
      // Not inside a link or path ("/doesnt-load"), and a capitalised word mid-sentence (not at a line start) is a name ("Arent Fox").
      const re = new RegExp('(?<![\\w/.\\-])' + typo + '(?![\\w/\\-])', 'gi');
      const hits = [...original.matchAll(re)].filter((m) => !quoted(inOriginal, m.index)), inOut = quotes(out);
      if (!hits.length) continue;
      if ([...out.matchAll(re)].some((m) => !quoted(inOut, m.index))) { out = out.replace(re, (m, i, s) => (quoted(inOut, i) || (/^[A-Z][a-z]/.test(m) && /[^.!?\s][ \t\u00a0]*$/.test(s.slice(0, i))) ? m : matchCase(right, m))); continue; }
      // The model swapped the typo for a different near word ("teh" → "tbh"): use the intended one.
      // Only a new word with the same first letter, once per typo, so unrelated new words are left alone.
      // "do not" for "dont" or "that is" for "thats" is the intended word spelled out, not a near word to swap.
      const spelled = right.replace(/n't$/, ' not').replace(/'re$/, ' are').replace(/'s$/, ' is');
      const fixed = countWord(right, out) + (spelled === right ? 0 : Math.max(0, countWord(spelled, out) - countWord(spelled, original)));
      if (fixed < hits.length) {
        let left = hits.length - fixed;
        // "you" may be a new object ("met you earlier"), not a mangled "youre": never make it "you're".
        // Nor "was" for "wasnt" when the rewrite says "was unable": "wasn't unable" would flip it. "does run" for "doesnt run" is still fixed.
        const base = (right.match(/^([a-z]+)['’](?:re|s|ll|ve|d|m)$/i) || [])[1] || (negated && spelled !== right ? spelled.split(' ')[0] : undefined);
        out = out.replace(/[A-Za-z']+/g, (w, i) => {
          const l = w.toLowerCase();
          if (left > 0 && !quoted(inOut, i) && !had.has(l) && l !== base && l[0] === typo[0] && editDistance(l, typo) <= 2) { left--; return matchCase(right, w); }
          return w;
        });
      }
    }
    return fixGrammar(original, out);
  }
  // Grammar slips a small model often leaves in ("I has", "we was"). Fixed only when the writer's text had them. Same as TextSafety.swift.
  // Only subject-only pronouns, so "the thing I sent you was" is left alone.
  const GRAMMAR = [[/\b([Ii]) has\b/g, '$1 have'], [/\b(we|they) was\b/gi, '$1 were'], [/\b(t)heir (is|are|was|were)\b/gi, '$1here $2'],
    [/\b(should|could|would|must|might) of\b(?! course)/gi, '$1 have'], [/\b(he|she) don(['’]?)t\b/gi, '$1 doesn$2t'], [/(^|[.!?,;:]\s+|\b(?:and|but|so|because|cuz|if|that|when|whether|maybe|think|hope|guess|know|said|says|sure|bet)\s+)(t)heir going to\b(?! (?:the|a|an|my|your|his|her|its|our|their|this|that|these|those)\b)/gi, '$1$2hey\'re going to']];
  function fixGrammar(original, rewrite) {
    let out = rejoinTail(original, keepOfCourse(original, rewrite));
    for (const [re, to] of GRAMMAR) { re.lastIndex = 0; if (re.test(original)) out = out.replace(re, to); }
    return out;
  }
  // "…shipping it tbh" must not come back as "…shipping it. TBH.": a trailing word the model split off goes back on the sentence. Same as TextSafety.swift.
  function rejoinTail(original, rewrite) {
    const tail = original.match(/[\p{L}\p{N}]\s+([\p{L}]+)\W*$/u);
    if (!tail || !CHAT.has(tail[1].toLowerCase())) return rewrite;
    const re = new RegExp('([\\p{L}\\p{N}])([.!?;])\\s+' + tail[1] + '([.!?]*)\\s*$', 'iu');
    return rewrite.replace(re, (m, last, sep, end) => last + ' ' + tail[1] + (/[?!]/.test(sep) ? sep : end));
  }
  // Fix only must not cut the writer's words: if the rewrite drops two or more of them and gets two or more words shorter,
  // only the deterministic fixes are applied to the original. Same as TextSafety.swift (cutsWords).
  // Code spans are left out: restoreCode puts them back as written anyway.
  const tokens = (s) => s.replace(CODE, ' ').toLowerCase().replace(/’/g, '\'').match(/[\p{L}\p{N}']+/gu) || [];
  function cutsWords(original, rewrite) {
    const base = tokens(fixTypos(original, original)), left = new Map();
    for (const w of tokens(rewrite)) left.set(w, (left.get(w) || 0) + 1);
    const gone = [];
    for (const w of base) { const n = left.get(w) || 0; if (n) left.set(w, n - 1); else gone.push(w); }
    if (gone.length >= 2 && base.length - tokens(rewrite).length >= 2) return true;
    // A word swapped for an unrelated one ("Great work" → "Great job") is a rewrite, not a fix; "is" → "are", "seen" → "saw" or "realy" → "really" is a fix.
    const added = [...left].flatMap(([w, n]) => Array(n).fill(w));
    const near = (a, b) => editDistance(a, b) <= 2 || a[0] === b[0] || (AUX.has(a) && AUX.has(b)) || (GO.has(a) && GO.has(b));
    // A dropped word with nothing like it added ("hey r u" → "hey, u") is a cut too; a dropped helper verb ("I has went" → "I went") is a fix.
    const lost = gone.filter((w) => !added.some((x) => near(w, x)));
    if (lost.some((w) => !AUX.has(w))) return true;
    // "I have finished" → "I haven't finished" flips the meaning; so does a writer's slang turned into another word ("ngl" → "ngg").
    if (negations(base) !== negations(tokens(rewrite)) || gone.some((w) => CHAT.has(w))) return true;
    // A statement turned into a question ("review them first" → "review them first?") changes the meaning too; a "?" added to
    // a question ("is it ready" → "is it ready?") is a fix.
    if (questionsAStatement(original, rewrite)) return true;
    return lost.length > 0 && added.some((w) => !gone.some((x) => near(w, x)));
  }
  const QUESTION_LEAD = /^(?:is|are|am|was|were|do|does|did|can|could|would|will|should|shall|may|might|must|have|has|had|what|why|how|when|where|who|whom|whose|which|r|u|any|anyone|anybody|isn['’]?t|aren['’]?t|don['’]?t|doesn['’]?t|didn['’]?t|can['’]?t|won['’]?t|wouldn['’]?t|shouldn['’]?t)\b/i;
  // Sentence by sentence, so a "?" another sentence already had (or a comma added before "can you") can't hide it.
  const questionsAStatement = (original, rewrite) => {
    const pieces = (t) => t.replace(CODE, ' ').match(/[^.!?\n]*[.!?]+|[^.!?\n]+/g) || [];
    const asked = (p) => /\?\s*$/.test(p);
    const statement = (p) => asked(p) && !p.split(/[,;:]/).some((c) => QUESTION_LEAD.test(c.replace(/^\W+/, '')));
    const o = pieces(original), r = pieces(rewrite);
    return o.length === r.length ? r.some((p, i) => statement(p) && !asked(o[i])) : r.filter(statement).length > o.filter(statement).length;
  };
  const negations = (ws) => ws.filter((w) => /^(?:not|no|noone|never|nothing|nobody|none|nor|cannot|dont|doesnt|didnt|cant|couldnt|wont|wouldnt|shouldnt|isnt|arent|wasnt|werent|havent|hasnt|hadnt|aint|mustnt|neednt)$|n't$/.test(w)).length;
  // Chat shorthand Fix only never changes. Same list as RewriteGuard.slang in Guard.swift.
  const CHAT = new Set(('gng ngl tbh idk imo imho fr rn btw lol lmao brb omg ikr smh fyi asap bro bruh gonna wanna gotta kinda sorta yeah yep yup nope nah ok okay pls plz ' +
    'thx ty np nvm tho cuz coz bc idc wdym hbu wyd ofc afaik iirc dm lmk ttyl gg gm gn dude yo hey hiya ya yall y\'all ain\'t lemme gimme dunno tldr ' +
    'tmrw tmr msg pic pics ppl abt thru bday prolly rly srsly gtg jk wtf wth af sus lowkey highkey legit fam sis mate hmm uh um haha hehe aight ight wassup sup omw u ur r sry').split(' '));
  const GO = new Set(['go', 'goes', 'went', 'gone', 'going']);
  const AUX = new Set(['is', 'are', 'was', 'were', 'am', 'be', 'been', 'has', 'have', 'had', 'do', 'does', 'did']);
  // With code in the text, the fallback is the original untouched, so no code span can be corrected or swapped.
  const guardFixOnly = (original, rewrite) => (!cutsWords(original, rewrite) ? rewrite : /`[^`\n]+`/.test(original) ? original : fixTypos(original, original));
  // "I should of course check" is not a "should of" slip: if the model read it as one ("I should have checked"), the writer's words go back. Same as TextSafety.swift.
  const MODAL_PHRASE = /\b(should|could|would|must|might) (have|of course|of)\b(?: (\w+))?/gi;
  function keepOfCourse(original, rewrite) {
    if (countWord('of course', rewrite) >= countWord('of course', original)) return rewrite;
    const before = [...original.matchAll(MODAL_PHRASE)];
    // Paired in order; if the model added or dropped one, the pairing is unclear and nothing changes.
    if (before.length !== [...rewrite.matchAll(MODAL_PHRASE)].length) return rewrite;
    let i = 0;
    return rewrite.replace(MODAL_PHRASE, (s, modal, word) => {
      const b = before[i++];
      return b[2].toLowerCase() === 'of course' && word.toLowerCase() === 'have' && b[1].toLowerCase() === modal.toLowerCase() && b[3] ? modal + ' of course ' + b[3] : s;
    });
  }
  // Slang the writer typed stays when the model spelled it out ("thx" → "thanks"). Only new expansions are reverted.
  const SLANG_EXPANSIONS = { thx: ['thanks', 'thank you'], ty: ['thank you'], pls: ['please'], plz: ['please'], btw: ['by the way'], idk: ['i don\'t know', 'i do not know'],
    rn: ['right now'], imo: ['in my opinion'], tbh: ['to be honest'], u: ['you'], ur: ['your', 'you\'re'], gonna: ['going to'], wanna: ['want to'],
    sry: ['sorry'], cuz: ['because'], ppl: ['people'], msg: ['message'], tmrw: ['tomorrow'], nvm: ['never mind'], lmk: ['let me know'] };
  // Not part of a contraction ("you" in "you’re"); quoted words still count.
  const wordRe = (w) => new RegExp('(?<![A-Za-z][\'’])\\b' + w.replace(/'/g, '[\'’]') + '\\b(?![\'’][A-Za-z])', 'gi');
  const countWord = (w, s) => (s.match(wordRe(w)) || []).length;
  function keepSlang(original, rewrite) {
    let out = rewrite;
    for (const [short, longs] of Object.entries(SLANG_EXPANSIONS)) {
      let missing = countWord(short, original.replace(CODE, ' ')) - countWord(short, out.replace(CODE, ' '));
      for (const long of longs) {
        if (missing <= 0) break;
        if (countWord(long, original)) continue;
        out = out.replace(new RegExp(CODE.source + '|' + wordRe(long).source, 'gi'), (m) => (m[0] === '`' || missing-- <= 0 ? m : matchCase(short, m)));
      }
    }
    return out;
  }
  // ---------- talking to Ollama ----------
  const MAX_CHARS = 6000, GENERATE_MS = 180000;
  const base = (endpoint) => String(endpoint || DEFAULTS.endpoint).trim().replace(/\/+$/, '');
  const isLocalEndpoint = (endpoint) => /^http:\/\/(localhost|127\.0\.0\.1):11434$/.test(base(endpoint));
  // Only the model name itself (no registry, namespace or :tag) is checked, so qwen2.5:clipboard still counts. Mirrors CoachModel.isWritingModel.
  const isWritingModel = (name) => !/embed|bge|minilm|rerank|clip/i.test(String(name).split('/').pop().split(':')[0]);
  const fail = (code, message) => { const e = new Error(message); e.code = code; return e; };
  async function fetchT(url, opts, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { return await fetch(url, Object.assign({}, opts, { signal: c.signal })); }
    catch (e) { throw c.signal.aborted ? fail('timeout', 'timeout') : e; }
    finally { clearTimeout(t); }
  }
  function platform() {
    const n = typeof navigator !== 'undefined' ? navigator : {};
    const p = ((n.userAgentData && n.userAgentData.platform) || n.platform || n.userAgent || '').toLowerCase();
    return /mac/.test(p) ? 'mac' : /win/.test(p) ? 'windows' : 'linux';
  }
  /** This extension's own origin, e.g. chrome-extension://abc…; only this ID gets allowed, not every extension. */
  function extensionOrigin() {
    try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) return chrome.runtime.getURL('').replace(/\/$/, ''); } catch (e) { /* not in an extension */ }
    return 'chrome-extension://*';
  }
  function originFix(os, origin) {
    const o = origin || extensionOrigin();
    if (os === 'mac') return { steps: 'Easiest: in the HeyHumanly Mac app open Settings → Chrome extension and press Allow. Or paste this in Terminal, then quit Ollama from the menu bar and open it again (lasts until you restart your Mac):', command: 'launchctl setenv OLLAMA_ORIGINS "' + o + '"' };
    if (os === 'windows') return { steps: 'Paste this in PowerShell or Command Prompt, then right-click the Ollama icon in the system tray, choose Quit, and open Ollama again:', command: 'setx OLLAMA_ORIGINS "' + o + '"' };
    return { steps: 'If Ollama runs as a system service (the default Linux install), paste this in a terminal. It saves the setting and restarts Ollama. If you start it yourself, run OLLAMA_ORIGINS="' + o + '" ollama serve instead.', command: 'sudo mkdir -p /etc/systemd/system/ollama.service.d && printf \'[Service]\\nEnvironment="OLLAMA_ORIGINS=' + o + '"\\n\' | sudo tee /etc/systemd/system/ollama.service.d/heyhumanly.conf >/dev/null && sudo systemctl daemon-reload && sudo systemctl restart ollama' };
  }
  const OFFLINE = (endpoint) => 'Can’t reach Ollama at ' + base(endpoint) + '. Open the Ollama app (or run: ollama serve) and try again. Not installed yet? Open setup.';
  const BLOCKED = 'Ollama is running, but it blocks this extension until you allow it. Open setup for the one command that fixes it.';
  const NOMODEL = 'Ollama has no writing model yet. Run: ollama pull qwen2.5:3b (about 2 GB), or open setup to download it.';
  function httpError(status) {
    return status === 403 ? fail('blocked', BLOCKED) : fail('http', 'Ollama returned an error (' + status + '). Quit and reopen Ollama, then try again.');
  }
  async function listModels(endpoint) {
    const r = await fetchT(base(endpoint) + '/api/tags', {}, 5000); if (!r.ok) throw httpError(r.status);
    return ((await r.json()).models || []).map((m) => m.name);
  }
  /** Live setup checks. Chrome sends no Origin header on GET, so a POST is the only way to see whether Ollama blocks us. */
  async function diagnose(endpoint) {
    const d = { endpoint: base(endpoint), local: isLocalEndpoint(endpoint), running: false, allowed: null, models: [], writing: [] };
    let r; try { r = await fetchT(d.endpoint + '/api/tags', {}, 4000); } catch (e) { return d; }
    d.running = true;
    if (r.ok) { try { d.models = ((await r.json()).models || []).map((m) => m.name); } catch (e) { /* not Ollama */ } }
    d.writing = d.models.filter(isWritingModel);
    try {
      const s = await fetchT(d.endpoint + '/api/show', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: d.models[0] || 'heyhumanly-setup-check' }) }, 5000);
      d.allowed = s.status !== 403;
    } catch (e) { /* leave unknown */ }
    return d;
  }
  /** Streams `ollama pull`; onProgress gets { status, completed, total }. */
  async function pullModel(endpoint, name, onProgress) {
    const r = await fetch(base(endpoint) + '/api/pull', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: name, stream: true }) });
    if (!r.ok) throw httpError(r.status);
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); const lines = buf.split('\n'); buf = lines.pop();
      for (const line of lines) { if (!line.trim()) continue; const j = JSON.parse(line); if (j.error) throw fail('pull', j.error); onProgress && onProgress(j); }
    }
  }
  async function pickModel(endpoint, wanted) {
    const models = await listModels(endpoint);
    if (wanted && models.includes(wanted)) return wanted;
    for (const pref of ['qwen2.5:7b', 'qwen2.5:3b', 'gemma4:12b', 'llama3.2', 'mistral']) if (models.includes(pref)) return pref;
    const writing = models.filter(isWritingModel);
    if (!writing.length) throw fail('nomodel', NOMODEL);
    return writing[0];
  }
  // Chrome's built-in model (Prompt API, Gemini Nano). Runs on this computer once Chrome has downloaded it.
  const LM = () => (typeof LanguageModel !== 'undefined' ? LanguageModel : null);
  const BUILTIN_STATUS_MS = 2000;
  const BUILTIN_OPTS = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
  /** 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' (no Prompt API in this Chrome or context). */
  async function builtinStatus() {
    const lm = LM(); if (!lm) return 'unsupported';
    // Some Chrome builds never settle availability(); fall back to Ollama instead of hanging.
    let t; try {
      return await Promise.race([lm.availability(BUILTIN_OPTS), new Promise((r) => { t = setTimeout(() => r('unavailable'), BUILTIN_STATUS_MS); })]);
    } catch (e) { return 'unavailable'; } finally { clearTimeout(t); }
  }
  /** Creates a session, downloading Chrome's model first if needed. Downloads must start from a click. */
  async function builtinSession(onProgress) {
    const lm = LM(); if (!lm) throw fail('unsupported', 'This Chrome has no built-in model.');
    return lm.create(Object.assign({}, BUILTIN_OPTS, { temperature: 0.2, topK: 3,
      monitor(m) { if (onProgress) m.addEventListener('downloadprogress', (e) => onProgress(e.loaded)); } }));
  }
  async function builtinTighten(text, goal, casual) {
    const session = await builtinSession();
    let t; try {
      const raw = await Promise.race([session.prompt(promptFor(text, goal, casual)),
        new Promise((_, rej) => { t = setTimeout(() => rej(fail('timeout', 'Chrome’s built-in model took more than 3 minutes. Try a shorter piece of text.')), GENERATE_MS); })]);
      return raw;
    } finally { clearTimeout(t); try { session.destroy(); } catch (e) { /* already gone */ } }
  }
  // Professional is asked to spell slang out; every other style keeps it. Fix only also keeps every word.
  // Small models invent content: a cause the writer never gave ("late due to a bug") or a whole new sentence ("I apologize for any
  // confusion."). A new cause falls back to the deterministic fixes; a sentence that shares no content word with the original is
  // dropped. An apology or assistant line the writer never wrote ("We apologize for the delay.", "Let me know if you need help.") or a
  // rewrite whose content words are all new (none of the writer's) falls back to the deterministic fixes. Friendly may add warmth and sentences,
  // so it only gets the assistant and content checks. Same as TextSafety.swift (dropInvented).
  const CAUSAL = /\b(?:due to|because|cuz|coz|bcuz|b\/c|therefore|as a result|caused by|so that|hence|thus)\b/gi;
  const ADDED_CHAT_SLANG = 'idk imo imho ngl tbh lol lmao smh ikr jk fr btw fyi bruh bro omg'.split(' ');
  const ASSISTANT = /\b(?:here['’]?s|here is) (?:a|an|the|your) [^.!?:\n]*\b(?:version|rewrite|message)\b|\bI['’]?d be (?:happy|glad) to (?:help|explain|walk (?:you|u) through|go over|clarify|answer)\b|\bI['’]?m (?:happy|glad) to help\b|\bno problem at all\b|\bfeel free to ask\b|\bask me again\b|\bif you need (?:any )?(?:more|further|additional) (?:help|info|information|assistance)\b|\b(?:sorry|sry) to hear\b|\b(?:thank(?:s| you)|thx|ty) for (?:sharing )?(?:your|the) (?:feedback|kind words|compliment)\b|\bI['’]?m (?:so |really )?glad (?:to hear|you like)\b|\bI appreciate your (?:feedback|kind words|recognition)\b|\b(?:clarify|explain) what (?:you|u) mean\b|\bwhat (?:you|u)(?:['’]?re| are| r) referring to\b|\bhope this helps\b|\bwhat (?:else )?(?:do|can) (?:you|u) need help with\b|\bthank(?:s| you) for letting (?:me|us) know\b|\bwould (?:you|u) like (?:to know more|me to (?:explain|elaborate|go over))\b/gi;
  // "Could you please provide more details…?" asks the writer, unless the writer already asked for details.
  const DETAILS_ASK = /\b(?:could|can|would) (?:you|u) (?:please )?(?:provide|share|give|send)(?: me| us)? (?:more|some|additional|further) (?:details?|info|information|context)\b/i;
  const DETAILS_WORDS = /\b(?:details?|info|information|context)\b|\b(?:tell (?:me|us)|share|say|explain) (?:a (?:bit|little) )?more\b(?!\s+of\b)/i;
  // "Could you please clarify/confirm…?" asks the reader something the writer never asked.
  const CLARIFY_ASK = /\b(?:could|can|would) (?:you|u) (?:please )?(?:clarify|confirm|elaborate|advise)\b/i;
  const CLARIFY_VERB = /(?:^|[.!?;,]\s*|\b(?:and|then|also) )\W*(?:(?:please|pls|plz|kindly) )?(?:clarify|confirm|elaborate|advise)\b/i;
  const ownDetailsAsk = (text) => DETAILS_WORDS.test(text) && STILL_ASKED.test(text);
  // The prompt's own instructions echoed back ("same energy, same slang…") are not a rewrite.
  const PROMPT_ECHO = /\b(?:same energy|same slang|same contractions|writer['’]s register|formal, polite or corporate)\b/i;
  const INTRO = /\b(?:here['’]?s|here is) (?:a|an|the|your) [^.!?:\n]*\b(?:version|rewrite|message)\b/gi;
  const APOLOGY = /\b(?:apologi[sz]e[sd]?|apologies|sorry|sry|srry|soz|my (?:mistake|bad)|oops)\b/gi;
  const STOP = new Set(['have', 'that', 'this', 'with', 'from', 'your', 'will', 'would', 'could', 'should', 'there', 'their', 'what', 'when', 'been',
    'were', 'they', 'just', 'more', 'need', 'also', 'about', 'into', 'them', 'then', 'than', 'some', 'please', 'thanks', 'thank']);
  const contentWords = (s) => new Set(tokens(s).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.slice(0, 4)));
  function dropInvented(original, rewrite, friendly = false) {
    // Backticks the writer never typed aren't code, so text the model wraps in them is still checked.
    const plain = (s) => (/`[^`\n]+`/.test(original) ? s.replace(CODE, ' ') : s.replace(/`/g, ''));
    const hits = (re, s) => (plain(s).match(re) || []).length;
    const fallback = /`[^`\n]+`/.test(original) ? original : fixGrammar(original, fixTypos(original, original));
    if (!friendly && hits(CAUSAL, rewrite) > hits(CAUSAL, original) + hits(/\bbc\b/g, original)) return fallback;
    const originalText = plain(original), rewriteText = plain(rewrite);
    if (ADDED_CHAT_SLANG.some((short) => countWord(short, rewriteText) > 0 && countWord(short, originalText) === 0 &&
      !(SLANG_EXPANSIONS[short] || []).some((long) => original.toLowerCase().includes(long)))) return fallback;
    if (PROMPT_ECHO.test(rewriteText) && !PROMPT_ECHO.test(originalText)) return fallback;
    // The writer's own slang spelled out ("lmk if thats ok" → "let me know if that is okay") is not added content.
    const known = (s) => {
      const spelled = Object.entries({ ...SLANG_EXPANSIONS, ok: ['okay'] }).filter(([short]) => countWord(short, s.replace(CODE, ' '))).map(([, longs]) => longs.join(' '));
      return new Set([...contentWords((s + ' ' + fixTypos(s, s)).replace(/`/g, ' ')), ...contentWords(spelled.join(' '))]);
    };
    const written = contentWords((original + ' ' + fixTypos(original, original)).replace(/`/g, ' ')), seen = known(original);
    // Friendly may add a friendly line, but not a question or proposal the writer never made ("How about grabbing a coffee?").
    const out = dropAddedSentences(original, rewrite, known, friendly);
    // A rewrite that opens with an assistant line ("Sorry to hear that!") is a reply, even if that line gets trimmed below.
    const lead = rewrite.split(/(?<=[.!?])\s+/)[0].replace(INTRO, ' ');
    if (hits(ASSISTANT, lead) > hits(ASSISTANT, original)) return fallback;
    if (hits(ASSISTANT, out) > hits(ASSISTANT, original)) return fallback;
    const leadText = plain(lead), outText = plain(out);
    if ((DETAILS_ASK.test(leadText) || DETAILS_ASK.test(outText)) && !ownDetailsAsk(original)) return fallback;
    if ((CLARIFY_ASK.test(leadText) || CLARIFY_ASK.test(outText)) && !STILL_ASKED.test(originalText) && !CLARIFY_VERB.test(originalText)) return fallback;
    if (!friendly && hits(APOLOGY, out) > hits(APOLOGY, original)) return fallback;
    // A rewrite whose content words are all new replaced the message instead of rewriting it.
    const kept = contentWords(out.replace(/`/g, ' '));
    if (written.size >= 3 && kept.size > 0 && ![...seen].some((w) => kept.has(w))) return fallback;
    // A rewrite that drops the writer's request ("…tests. pls fix asap" → "…tests.") loses what they asked for.
    if (!friendly && dropsRequest(original, out)) return fallback;
    return out;
  }
  // Only when no request is left and none of the words the writer asked about survive: "Please send the draft" → "Send the draft, thanks" stays.
  function dropsRequest(original, rewrite) {
    const r = rewrite.replace(CODE, ' '), have = new Set(tokens(r).map((w) => w.slice(0, 4)));
    const words = (t) => tokens(t).filter((w) => w.length >= 3 && !STOP.has(w) && !ASK_WORD.test(w));
    const asks = [...original.replace(CODE, ' ').matchAll(ASK_CLAUSE)];
    // Each request is checked on its own words, those after the ask or, for "retry it please", before it.
    const lost = asks.filter((m) => { const w = words(m[2]).length ? words(m[2]) : words(m[1]); return w.length > 0 && !w.some((x) => have.has(x.slice(0, 4))); }).length;
    return lost > 0 && r.split(/(?<=[.!?])\s+/).filter((p) => STILL_ASKS.test(p)).length < asks.length;
  }
  const ASK_WORD = /^(?:please|pls|plz|can|could|would|will|you|u|the|and|for|but|our|its|his|her|him|she|was|are|has|had|too|also)$/;
  const ASK_CLAUSE = /([^.!?,;]*?)(?:\b(?:can|could|would|will) (?:you|u)\b|\b(?:please|pls|plz)\b)([^.!?,;]*)/gi;
  const STILL_ASKS = /\b(?:can|could|would|will) (?:you|u)\b|\b(?:please|pls|plz|kindly|let me know|lmk)\b|\?/i;
  const WRITER_ASKS = /\b(?:can|could|would|will) (?:you|u)\b|\b(?:please|pls|plz)\b/i;
  const REQUEST = /^\W*(?:(?:can|could|would|will) (?:you|u)\b|please\b)/i;
  function dropAddedSentences(original, rewrite, known, questionsOnly = false) {
    const seen = known(original);
    const SENTENCE = /(?:`[^`\n]+`|[.!?]+(?=\S)|[^.!?])+(?:[.!?]+|$)\s*/g;
    const parts = rewrite.match(SENTENCE) || [rewrite];
    if (parts.join('') !== rewrite) return rewrite;
    // Only sentences the model added, and only at the start or end: a rewritten sentence of the writer's always stays.
    let extra = parts.length - (original.match(SENTENCE) || [original]).length, a = 0, b = parts.length;
    // The writer's own question reworded ("can u look?" → "Could you please assist?") stays, unless the model added a question.
    // Only a request the writer made ("can u…", "pls…") reworded as one ("Could you…?"); any other new question still goes.
    const asks = (t) => (t.replace(CODE, ' ').match(/\?/g) || []).length;
    const ownRequest = asks(rewrite) <= asks(original) && WRITER_ASKS.test(original.replace(CODE, ' '));
    const unrelated = (p) => { const w = [...contentWords(p)]; return (!questionsOnly || (/\?\s*$/.test(p) && asks(rewrite) > asks(original))) && w.length > 0 && !w.some((x) => seen.has(x)) && !(ownRequest && REQUEST.test(p) && /\?\s*$/.test(p)); };
    // A statement that rewords the writer's first or last clause ("nice job" → "Well done!") stays: the rest doesn't cover that clause.
    // A reworded question of the writer's is kept or dropped as a question, so only their statements hold a place here.
    const segs = original.replace(CODE, ' ').split(/([.!?;,]+)/), clauses = [];
    for (let i = 0; i < segs.length; i += 2) { const w = known(segs[i]); if (w.size) clauses.push({ w, q: (segs[i + 1] || '').includes('?') }); }
    // As many unrelated statements next to the writer's text stay as there are edge clauses it doesn't cover; the rest still go.
    const isQ = (p) => /\?\s*$/.test(p);
    const uncovered = (cl, core) => { const w = [...contentWords(core.join(' '))]; let n = 0; for (const c of cl) { if (w.some((x) => c.w.has(x))) break; if (!c.q) n++; } return n; };
    let r = b; while (r - a > 1 && unrelated(parts[r - 1])) r--;
    const keepEnd = uncovered([...clauses].reverse(), parts.slice(a, r));
    while (extra > 0 && b > r && (isQ(parts[b - 1]) || parts.slice(r, b - 1).filter((p) => !isQ(p)).length >= keepEnd)) { b--; extra--; }
    let l = a; while (b - l > 1 && unrelated(parts[l])) l++;
    const keepStart = uncovered(clauses, parts.slice(l, b));
    while (extra > 0 && a < l && (isQ(parts[a]) || parts.slice(a + 1, l).filter((p) => !isQ(p)).length >= keepStart)) { a++; extra--; }
    return a === 0 && b === parts.length ? rewrite : parts.slice(a, b).join('').trim();
  }
  // Small models sometimes answer the message instead of rewriting it ("thx for the help" -> "No problem at all!", "Can you send
  // it?" -> "Sure, I can send it."). Every style, Friendly too, then falls back to the deterministic fixes. Same as
  // TextSafety.swift (dropReply).
  const REPLY = /^\W*(sure|no problem|of course|absolutely|certainly|you['’]re welcome|you are welcome|happy to|glad to|great question|my pleasure|anytime|no worries|shoot|it['’]?s (?:okay|ok|fine|alright|all right)|that['’]?s (?:okay|ok|fine)|don['’]?t worry)\b/i;
  const ASKS = /\b(?:can|could|would|will) you\b/i, OFFERS = /\bI(?:['’]ll| will| can(?!['’]t)| could)\b/i;
  const ACK = /^\W*(?:yep|yeah|yes|yup|ok|okay|sure|np|no prob|will do|got it|sounds good|of course|absolutely|certainly)\b/i;
  const LEAD_INTRO = /^\W*(?:here['’]?s|here is) (?:a|an|the|your) [^.!?:\n]*\b(?:version|rewrite|message)\b[^.!?:\n]*[.!:]?\s*/i;
  const opener = (s) => ((s.replace(LEAD_INTRO, '').match(REPLY) || [])[1] || '').toLowerCase().replace(/’/g, "'");
  // The model swapped who is speaking: "Im running late" → "You are running late", or "r u free?" → "I'm free.".
  const I_LEAD = /^\W*(?:i['’]m|i['’]ll|i['’]ve|i['’]d|im|i am|i)\b/i, YOU_LEAD = /^\W*(?:you['’](?:re|ll|ve|d)|youre|you|ur|u)\b/i;
  const YOU = /\b(?:you|u|ur|your|youre|you['’](?:re|ll|ve|d))\b/i, ME = /\b(?:i|im|i['’]m|i['’]ll|i['’]ve|i['’]d|me|my)\b/i;
  const SUBJECT_VERB = /^\W*(?:(?:am|are|is|was|were|be|been|will|would|have|has|had|r|can|could|should|shall|may|might|must|do|does|did|not|never|just|also|still|really|\p{L}+ly)\s+)*(\p{L}+)/iu;
  const firstSentence = (s) => s.replace(CODE, ' ').trim().split(/(?<=[.!?])\s+/)[0];
  // Answers that reword the word asked about: "r u free?" → "I'm available."
  const ANSWER = { avai: 'free', free: 'avai' }, NOT = /\b(?:not|never|\w+n['’]t|cant|dont|wont|isnt|arent|wasnt|didnt|doesnt)\b/i;
  // "not sure…" is the writer's own doubt even as a question; "stuck…?" may ask the reader.
  const STATE_LEAD = /^\W*(?:(?:still|just|really|so|honestly|kinda)\s+)*(?:not sure|unsure|(?:confused|stuck|lost|worried|tired|sorry|glad|happy|excited|annoyed|frustrated)\b(?![^.!?,;\n]*\?))/i;
  const STATE_YOU = /\byou(?:['’]re| are| were| seem| feel)\b|\b(?:confuses|confused|bothers|worries|surprises|annoys|frustrates) you\b/i;
  const REQUEST_YOU = /\b(?:can|could|would|will|do|did|have|are|thank)\s+(?:you|u)\b/gi;
  // The writer asking about their own next step ("should i follow up?") is now asked of the reader ("Should you reach out…?").
  // "Can I get an update?" → "Could you provide an update?" is the same request, so only advice and next-step questions count.
  const ASKS_SELF = /\b(?:should|shall|must|am)\s+i\b|\bdo\s+i\s+(?:need|have)\s+to\b/i, ASKS_READER = /\b(?:should|shall|must|are)\s+(?:you|u)\b|\bdo\s+(?:you|u)\s+(?:need|have)\s+to\b/i;
  // …or handed to the reader as a request: "should i follow up?" → "would you mind following up?"
  const ASKS_READER_TO = /\b(?:would\s+(?:you|u)\s+mind|(?:can|could|will|would)\s+(?:you|u)\s+(?:please\s+)?\p{L}+)/iu;
  // Only a question that opens its clause ("…, should i follow up?"), not "Not only am I free…"; "would you recommend that I follow up?" still leaves the step to the writer.
  const ASKS_SELF_Q = /(?:^|[.!?,;:—–]\s*|\s-\s+|\b(?:so|and|but|or)\s+)(?:then\s+)?(?:(?:how|when|where|what|why|which|who)\s+(?:\p{L}+\s+)?)?(?:(?:should|shall|must)\s+i\b|am\s+i\s+(?:supposed|meant|expected|required|allowed)\s+to\b|do\s+i\s+(?:need|have)\s+to\b)/imu;
  const KEEPS_STEP = /\b(?:recommend|suggest|advise|think|confirm|know|tell\s+me)\s+(?:that\s+|if\s+|whether\s+)?(?:i|we)\b|\b(?:advise|recommend|tell|want|need)\s+(?:me|us)\s+to\b|\b(?:that|if|whether)\s+(?:i|we)\s+(?:should|shall|must|need\s+to|have\s+to|(?:am|are)\s+(?:supposed|meant|expected|required|allowed)\s+to)\b/i;
const FUNCTION_WORD = /^(?:of|for|to|is|was|are|and|or|but|so|the|a|an|in|on|at|by|with|from|that|this|it|has|have|had|will|would|can|could|please|now|today|again|too|yet|already|anymore|i|you|we|he|she|they|me|us|them|if|when|since|because|then|my|your)$/;
function swapsSpeaker(original, rewrite) {
    const o = firstSentence(original), r = firstSentence(rewrite.replace(LEAD_INTRO, ''));
    const verb = (s, lead) => ((s.replace(lead, '').match(SUBJECT_VERB) || [])[1] || '').toLowerCase().slice(0, 4);
    // The writer's "im confused…" or "not sure…" is now the reader's state: "it confuses you…", "You're unsure…". "Are you…?" and "You will find…" are fine.
    const po = original.replace(CODE, ' '), pr = rewrite.replace(CODE, ' ');
    if (!YOU.test(po) && STATE_YOU.test(pr.replace(REQUEST_YOU, ' ')) && !ME.test(pr) && (ME.test(po) || (YOU_LEAD.test(r) && STATE_LEAD.test(po)))) return true;
    if (ASKS_SELF.test(po) && !YOU.test(po) && ASKS_READER.test(pr) && !ME.test(pr)) return true;
    if (ASKS_SELF_Q.test(po) && !YOU.test(po) && !ASKS_SELF.test(pr) && ASKS_READER_TO.test(pr) && !KEEPS_STEP.test(pr)) return true;
    if (I_LEAD.test(o) && YOU_LEAD.test(r) && !YOU.test(o) && verb(o, I_LEAD) !== '' && verb(o, I_LEAD) === verb(r, YOU_LEAD)) return true;
    // "how do i reset my password?" → "To reset your password, click…": the writer's "my" is now the reader's "your".
    // "my review notes" → "my notes before your review" is fine: the writer still owns the notes.
    const owned = (t, who) => [...t.matchAll(new RegExp('\\b' + who + '\\s+(\\p{L}+)(?=(?:\\s+(\\p{L}+))?)', 'giu'))].map((m) => [m[1].toLowerCase(), (m[2] || '').toLowerCase()]);
    const yours = new Set(owned(pr, 'your').map(([w]) => w)), still = new Set(owned(pr, 'my').map(([w]) => w));
    if (!YOU.test(po) && owned(po, 'my').some(([w, next]) => yours.has(w) && !still.has(w) && !(next && !FUNCTION_WORD.test(next) && still.has(next)))) return true;
    // An answer repeats the word asked about ("r u free?" → "I'm free."), even before a new question; "I'd like to know what time works" still asks.
    const asked = new Set(tokens(o).map((w) => w.slice(0, 4)));
    const v = verb(r, I_LEAD);
    // The writer's own later "I'm free after 3", moved first, is not an answer.
    const own = original.replace(CODE, ' ').trim().split(/(?<=[.!?])\s+/).slice(1).some((s) => I_LEAD.test(s) && verb(s, I_LEAD) === v && NOT.test(s) === NOT.test(r));
    return /\?/.test(o) && YOU.test(o) && !ME.test(o) && I_LEAD.test(r) && !YOU.test(r) && !/\?/.test(r) && (asked.has(v) || asked.has(ANSWER[v])) && !own;
  }
  // The writer's question or "lmk", with no question or request left, was answered instead of rewritten ("can someone explain why…" → "Redis is great…").
  const ASKED = /^\W*(?:(?:is|are|was|were)\s+(?:u|you|we|i|someone|anyone|anybody|they|he|she|it|this|that|there|the)\b|(?:can|could|would|will|do|does|did|should|has|have|r)\s+(?:u|you|we|i|someone|anyone|anybody|they|he|she)\b|(?:can|could|would|will|does|did|should|has)\s+(?:the|this|that|it|these|those|there)\b|(?:who|what(?!\s+(?:is|was)(?:\s+\p{L}+){1,4}\s+(?:is|was)\b(?!\s+(?:it|there|they|he|she|we|you|u|i)\b))|why|how|when|where|which)(?:['’]?s\b|\s+(?:is|are|was|were|do|does|did|can|could|would|will|should|has|have)\b)|(?:whos|whats|hows|wheres)\b)/iu;
  const WH_LEAD = /^\W*(?:who|what|why|how|when|where|which|whos|whats|hows|wheres)\b/i;
  const OWN_OFFER = /\b(?:to|can i|i can|could i|i could)\s+(?:help|assist|support)\b/i;
  // "Why not take Friday off?" suggests an answer to "is it ok if i take friday off?".
  const SUGGESTS = /(?:^|[.!?]\s+)\W*why not\b/i;
  const OWN_SUGGESTION = /\b(?:why not|why don['’]?t|how about|what about|let['’]?s|should we|shall we|maybe we|we (?:should|could))\b/i;
  const HELP_OFFER = /\bhow (?:can|may) I (?:help|assist)\b/i;
  const LMK = /\b(?:lmk|let me know)\b/i;
  const ADDRESSES_WRITER = /\byou(?:['’]re| are| might be| may be)\s+(?:trying|looking|asking|wondering|referring|hoping|working)\b|\b(?:sounds|seems|looks) like you\b|\bwhy (?:do|did|would) you (?:want|need)\b/i;
  const STILL_ASKED = /\?|\b(?:can|could|would|will) (?:you|u|someone|anyone)\b|\b(?:please|pls|plz|kindly|let me know|lmk|tell me|ping me|text me|wonder(?:ing)?|like to know|curious)\b/i;
  const ASK_VERB = /^\W*(?:can|could|would|will)\s+(?:u|you|someone|anyone|anybody)\s+(?:please\s+|pls\s+|plz\s+)?(\p{L}+)/iu;
  const FIRST_WORD = /^\W*(\p{L}+)/u;
  const REQUESTED_VERB_OF = /^\W*\p{L}+\s+of\b/iu;
  const COPULA = /\b(?:is|are|was|were|has been|have been)\b/i;
  const dropsAsk = (original, rewrite) => {
    const o = original.replace(CODE, ' ');
    const plainRewrite = rewrite.replace(CODE, ' ');
    const split = (text) => text.split(/[.!?,;]\s+|\n/);
    const originalSegments = split(o), rewriteSegments = split(plainRewrite);
    const verbs = originalSegments.map((s) => (s.trim().match(ASK_VERB) || [])[1]?.toLowerCase()).filter(Boolean);
    const rewriteSentences = plainRewrite.split(/(?<=[.!?])\s+|\n/);
    const startsWithRequestedVerb = verbs.some((verb) => rewriteSentences.some((s) => {
      const sentence = s.trim();
      return (sentence.match(FIRST_WORD) || [])[1]?.toLowerCase() === verb &&
        !REQUESTED_VERB_OF.test(sentence) && !COPULA.test(sentence);
    }));
    const stillAsked = STILL_ASKED.test(plainRewrite) ||
      rewriteSegments.some((s) => ASKED.test(s.trim()) && !WH_LEAD.test(s.trim())) ||
      rewriteSentences.some((s) => ASKED.test(s.trim())) || startsWithRequestedVerb;
    // "can someone explain…" → "Why not share what you're trying to achieve?" turns the question back on the writer.
    const asksWriter = (!YOU.test(o) && ADDRESSES_WRITER.test(plainRewrite)) || (SUGGESTS.test(plainRewrite) && !OWN_SUGGESTION.test(o)) || (HELP_OFFER.test(plainRewrite) && !OWN_OFFER.test(o) && !HELP_OFFER.test(o));
    return (o.includes('?') || originalSegments.some((s) => ASKED.test(s.trim())) || LMK.test(o)) && (!stillAsked || asksWriter);
  };
  // The writer's own opener, also when typed without its apostrophe at the start of a sentence ("its fine, no worries" → "It's fine").
  const ownOpener = (original, op) => original.toLowerCase().replace(/’/g, "'").includes(op) ||
    new RegExp('(?:^|[.!?]\\s+)\\W*' + op.replace(/'/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(original.toLowerCase().replace(/['’]/g, '').trim());
  // A number the writer typed is gone ("12/3" → "December 3", "i cant make the 3pm, can we push to 4?" → "Can we push it to 4pm?").
  const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  function losesNumber(original, rewrite) {
    const nums = (t) => t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+/g) || [];
    const left = new Map();
    const plain = original.replace(CODE, ' ');
    // The writer's code spans come back via restoreCode; a span the model wrapped around the writer's own text still counts.
    for (const n of nums(rewrite.replace(CODE, (m) => plain.includes(m.slice(1, -1)) ? m : ' '))) left.set(n, (left.get(n) || 0) + 1);
    const spelled = tokens(rewrite);
    return nums(plain).some((n) => {
      const k = left.get(n) || 0;
      if (k) { left.set(n, k - 1); return false; }
      return !(Number(n) < NUMBER_WORDS.length && String(Number(n)) === n && spelled.includes(NUMBER_WORDS[Number(n)]));
    });
  }
  // A statement turned into a question ("…under /team/notes/2024" → "…/team/notes/2024?") when the writer asked nothing.
  const questionsStatement = (original, rewrite) => !STILL_ASKED.test(original.replace(CODE, ' ')) && questionsAStatement(original, rewrite);
  const replies = (original, rewrite) => losesNumber(original, rewrite) || questionsStatement(original, rewrite) || (opener(rewrite) !== '' && !(ACK.test(original) && (!original.includes('?') || rewrite.includes('?'))) && !ownOpener(original, opener(rewrite))) || (ASKS.test(original) && OFFERS.test(rewrite) && !OFFERS.test(original)) || swapsSpeaker(original, rewrite) || dropsAsk(original, rewrite);
  const dropReply = (original, rewrite) =>
    !replies(original, rewrite) ? rewrite : /`[^`\n]+`/.test(original) ? original : fixGrammar(original, fixTypos(original, original));
  // A leading "Sure," the writer didn't type is filler when a rewrite follows it ("Sure, could you send…"), not a reply.
  // Same as TextSafety.swift (dropFiller).
  const FILLER = /^\s*(sure|of course|absolutely|certainly)\s*[,!.]\s+(?=\S)/i;
  const OFFER_LEAD = /^\W*(?:I|we)(?:['’]ll| will| can(?!['’]t)| could| would)\b|^\W*(?:here|let me)\b/i;
  function dropFiller(original, rewrite) {
    const m = rewrite.match(FILLER);
    if (!m || original.toLowerCase().includes(m[1].toLowerCase())) return rewrite;
    const rest = rewrite.slice(m[0].length);
    // "Sure, lmk if thats ok." keeps only a scrap of the message: still a reply, not a rewrite.
    if (tokens(rest).length * 2 < tokens(original).length) return rewrite;
    // "Can you check it?" → "Certainly, the report looks good." answers the request; the rest of a rewrite still asks it.
    if (OFFER_LEAD.test(rest) || REPLY.test(rest) || (WRITER_ASKS.test(original.replace(CODE, ' ')) && !STILL_ASKS.test(rest.replace(CODE, ' ')))) return rewrite;
    // "Is it ready?" → "Sure, it is ready." answers the question instead of rewriting it.
    const asks = (t) => (t.replace(CODE, ' ').match(/\?+/g) || []).length;
    if (asks(rest) < asks(original)) return rewrite;
    // A word the writer typed in lowercase ("npm install") keeps its case.
    const first = (rest.match(/^\p{L}+/u) || [''])[0];
    const typed = first !== '' && new RegExp('(?<![\\p{L}\\p{N}_])' + first + '(?![\\p{L}\\p{N}_])', 'u').test(original);
    return /^[A-Z]/.test(m[1]) && !typed ? rest[0].toUpperCase() + rest.slice(1) : rest;
  }
  const slangStep = (goal) => (goal === 'formal' ? (o, r) => r : goal === 'fixOnly' ? (o, r) => guardFixOnly(o, keepSlang(o, r)) : keepSlang);
  const slangFor = (goal) => (o, r) => {
    const a = dropReply(o, slangStep(goal)(o, dropFiller(o, r)));
    const b = dropInvented(o, a, goal === 'friendly');
    return b === a ? b : dropReply(o, b);
  };
  async function tighten(text, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    text = text.trim(); if (!text) throw fail('empty', 'Select some text first.');
    if (text.length > MAX_CHARS) throw fail('long', 'That’s ' + text.length.toLocaleString('en-US') + ' characters. HeyHumanly works on up to ' + MAX_CHARS.toLocaleString('en-US') + ' at a time (a long email). Select one part and try again.');
    const casual = isCasual(text);
    if (o.engine === 'builtin' || (o.engine === 'auto' && await builtinStatus() === 'available')) {
      const cleaned = cleanRewrite(await builtinTighten(text, o.goal, casual), text);
      if (!cleaned) throw fail('empty', 'Chrome’s built-in model returned nothing. Try again.');
      return analyse(text, restoreCode(text, caseFor(o.goal)(text, slangFor(o.goal)(text, fixTypos(text, cleaned)))), casual, 'Chrome built-in model', o.goal);
    }
    let model; try { model = await pickModel(o.endpoint, o.model); } catch (e) { if (e.code && e.code !== 'timeout') throw e; throw fail('offline', OFFLINE(o.endpoint)); }
    let res; try {
      res = await fetchT(base(o.endpoint) + '/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, prompt: promptFor(text, o.goal, casual), stream: false, think: false, keep_alive: '30m', options: { temperature: 0.2, num_predict: Math.min(2048, Math.max(120, Math.ceil(text.length / 3) + 80)) } }) }, GENERATE_MS);
    } catch (e) {
      if (e.code === 'timeout') throw fail('timeout', model + ' took more than 3 minutes, so HeyHumanly stopped waiting. Try a shorter piece of text, or a smaller model such as qwen2.5:3b (Settings).');
      throw fail('offline', OFFLINE(o.endpoint));
    }
    if (!res.ok) { if (res.status === 404) throw fail('model', 'Model “' + model + '” isn’t installed. Run: ollama pull ' + model + ', or choose another model in Settings.'); throw httpError(res.status); }
    const j = await res.json(); if (j.error) throw fail('model', /not found/i.test(j.error) ? 'Model “' + model + '” isn’t installed. Run: ollama pull ' + model + ', or choose another model in Settings.' : 'Ollama said: ' + j.error);
    if (j.done_reason === 'length') throw fail('cutoff', 'The rewrite stopped before the end of your text, so it isn’t shown. Select a shorter part and try again.');
    const cleaned = cleanRewrite(j.response, text); if (!cleaned) throw fail('empty', 'The model returned nothing. Try again, or choose another model in Settings.');
    const rewrite = restoreCode(text, caseFor(o.goal)(text, slangFor(o.goal)(text, fixTypos(text, cleaned))));
    return analyse(text, rewrite, casual, model, o.goal);
  }
  function analyse(original, rewrite, casual, model, goal) {
    // Fix only and Professional are asked to correct capitalization, so a case-only edit counts there; elsewhere it doesn't.
    const norm = (s) => { s = s.trim().replace(/\s+/g, ' '); return goal === 'fixOnly' || goal === 'formal' ? s : s.toLowerCase(); };
    const unchanged = norm(original) === norm(rewrite);
    const ra = readability(original), rb = readability(rewrite);
    const moves = unchanged ? [] : detect(original, rewrite, casual);
    return { original, rewrite, casual, model, goal: goal || 'sameTone', unchanged, moves,
      next: moves.length && moves[0].tip ? 'Next time, work on one thing: ' + moves[0].habit.toLowerCase() + '. ' + moves[0].tip : '',
      stats: { wordsBefore: ra.words, wordsAfter: rb.words, gradeBefore: ra.label, gradeAfter: rb.label, read: clock(rb.readSeconds) } };
  }
  /** Rule-based checks only (no model), used when Ollama is off. */
  function quickCheck(text) {
    const casual = isCasual(text);
    return { original: text, casual, moves: detect(text, text, casual), stats: readability(text) };
  }

  root.HH = { DEFAULTS, MAX_CHARS, builtinStatus, builtinSession, isCasual, detect, tighten, analyse, quickCheck, restoreCode, fixTypos, fixGrammar, keepOfCourse, keepSlang, slangFor, cutsWords, losesNumber, dropInvented,
    dropReply, dropFiller, caseFor, keepLowercase, listModels, diagnose, pullModel, originFix, extensionOrigin, platform, isLocalEndpoint, isWritingModel, readability, buildPrompt, buildStylePrompt, promptFor, STYLES, STYLE_LIST, cleanRewrite, wordyHits, passiveHits, repeatedOpener, clock };
  if (typeof module !== 'undefined') module.exports = root.HH;
})(typeof self !== 'undefined' ? self : globalThis);
