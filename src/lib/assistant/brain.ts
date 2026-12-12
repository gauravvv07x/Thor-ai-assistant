import type { MemoryFact, Tone } from "./types";

type Ctx = {
  tone: Tone;
  name: string | null;
  memory: MemoryFact[];
  now: number;
  language?: string;
};

const pick = <T,>(arr: T[], seed: number) => arr[Math.abs(seed) % arr.length];

function nameOf(ctx: Ctx) {
  if (ctx.name) return ctx.name;
  const fact = ctx.memory.find((f) => /^(my name is|call me)/i.test(f.text));
  if (!fact) return null;
  const m = fact.text.match(/^(?:my name is|call me)\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

function timeString(now: number) {
  return new Date(now).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function dateString(now: number) {
  return new Date(now).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

function phrase(ctx: Ctx, genz: string, chill: string, pro: string) {
  return ctx.tone === "genz" ? genz : ctx.tone === "chill" ? chill : pro;
}

function hindiReply(input: string, ctx: Ctx): string {
  const text = input.trim();
  const lower = text.toLowerCase();
  const seed = text.length + ctx.now;
  const name = nameOf(ctx);

  if (/^(hi|hey|hello|namaste|namaskar|yo|sup)\b/.test(lower)) {
    return pick(
      [
        `नमस्ते${name ? ` ${name}` : ""} 🙏 बताओ, क्या करना है?`,
        `हाँ ${name ?? "दोस्त"}, मैं सुन रहा हूँ। बोलो।`,
      ],
      seed,
    );
  }
  if (/\b(kaise ho|how are you|kya haal)\b/.test(lower)) {
    return `मैं ठीक हूँ, धन्यवाद ⚡ तुम बताओ, कैसे हो?`;
  }
  if (/\b(time|samay|kitne baje)\b/.test(lower)) {
    return `अभी ${timeString(ctx.now)} बजे हैं ⏰`;
  }
  if (/\b(date|tarikh|aaj kaunsa din)\b/.test(lower)) {
    return `आज ${dateString(ctx.now)} है 📅`;
  }
  if (/\b(tum kaun|who are you|tumhara naam)\b/.test(lower)) {
    return `मैं थॉर हूँ — तुम्हारा निजी सहायक ⚡ मैं बात कर सकता हूँ, याद रख सकता हूँ, रिमाइंडर लगा सकता हूँ और ऐप्स खोल सकता हूँ।`;
  }
  if (/\b(help|madad|kya kar sakte)\b/.test(lower)) {
    return `मैं ये कर सकता हूँ 💫\n\n• "मुझे 6 बजे याद दिलाना"\n• "10 मिनट का टाइमर लगाओ"\n• "यूट्यूब खोलो"\n• "याद रखना मेरा नाम ... है"\n• या बस बात करो`;
  }
  if (/\b(thanks|thank you|shukriya|dhanyavad)\b/.test(lower)) {
    return `कोई बात नहीं ${name ?? "दोस्त"} 🫶 यही तो मेरा काम है।`;
  }
  if (/^(bye|goodbye|alvida|phir milenge)\b/.test(lower)) {
    return `फिर मिलेंगे ${name ?? ""} ✌️`;
  }
  if (/\b(joke|hasao|majak)\b/.test(lower)) {
    return pick(
      [
        `फ़ोन डॉक्टर के पास क्यों गया? क्योंकि उसके बहुत सारे *नोटिफिकेशन* अनसुलझे थे 📱😄`,
        `मेरी नींद और मेरा स्क्रीन टाइम — दोनों का रिश्ता बहुत जटिल है 💀`,
      ],
      seed,
    );
  }
  if (/\b(udaas|sad|tension|stress|thak|tired)\b/.test(lower)) {
    return `सुनो ${name ?? ""} 🫂 मैं यहाँ हूँ। मन हल्का करना है या कोई एक छोटा कदम लें?`;
  }
  if (/\b(weather|mausam|barish)\b/.test(lower)) {
    return `मौसम की जानकारी मेरे पास नहीं है 🌧️ शहर बताओ, मैं सर्च करने में मदद करूँगा।`;
  }
  if (/\b(bored|bore ho)\b/.test(lower)) {
    return `बोर हो रहे हो? चलो 25 मिनट का फोकस टाइमर लगाएँ, या बस बात करें 🎲`;
  }
  return `समझ गया — "${text}"। थोड़ा और बताओ, मैं ध्यान से सुन रहा हूँ 👂`;
}

export function localReply(input: string, ctx: Ctx): string {
  const text = input.trim();
  if (ctx.language?.toLowerCase().startsWith("hi")) return hindiReply(input, ctx);
  const lower = text.toLowerCase();
  const seed = text.length + ctx.now;
  const name = nameOf(ctx);
  const hi = name ? name : "bestie";

  if (/^(hi|hey|hello|yo|sup|hiya|heyy+|wassup|whats up)\b/.test(lower)) {
    return pick(
      [
        phrase(ctx, `yo ${hi} 👋 what we getting into?`, `Hey${name ? ` ${name}` : ""}, good to see you. What do you need?`, `Hello${name ? ` ${name}` : ""}. How can I help?`),
        phrase(ctx, `heyyy ${hi} ✨ i'm locked in, talk to me`, `Hi there. I'm ready when you are.`, `Hi. What would you like to do?`),
      ],
      seed,
    );
  }

  if (/\b(how are you|how you doing|how's it going|hows it going|wyd)\b/.test(lower)) {
    return phrase(
      ctx,
      `ngl i'm running at 100% ⚡ more importantly, how are *you*?`,
      `I'm doing well, thanks for asking. How are you doing?`,
      `I'm operating normally. How can I assist you today?`,
    );
  }

  if (/\b(reply|respond|draft|text back|message back|dm back)\b/.test(lower)) {
    const m = text.match(/\b(?:saying|that|with|about)\s+(.+)$/i);
    const gist = m ? m[1].replace(/[.!?]+$/, "").trim() : "";
    if (!gist) {
      return phrase(
        ctx,
        `say less — what's the message about and who's it for? i'll cook up a reply 👀`,
        `What should the reply say, and who is it for? I'll draft it.`,
        `What should the reply say, and who is it for? I'll draft it.`,
      );
    }
    return phrase(
      ctx,
      `here's a few options 💬\n\n1) "${gist} — bet, say less 😌"\n2) "noted! ${gist} ✨"\n3) "lowkey ${gist} lol, we move 🫡"\n\nwant it softer, funnier, or more savage?`,
      `Here are a few options:\n\n1) "${gist} — sure, see you then."\n2) "Got it, ${gist}."\n3) "${gist}, no worries."\n\nWant it warmer or shorter?`,
      `Draft options:\n\n1) "${gist} — understood."\n2) "Noted: ${gist}."\n3) "${gist}. Thank you."`,
    );
  }

  if (/\b(what time|time is it|current time)\b/.test(lower)) {
    return phrase(ctx, `it's ${timeString(ctx.now)} rn ⏰`, `It's ${timeString(ctx.now)}.`, `The current time is ${timeString(ctx.now)}.`);
  }

  if (/\b(what.*(date|day)|today'?s date|what day)\b/.test(lower)) {
    return phrase(ctx, `it's ${dateString(ctx.now)} 📅`, `Today is ${dateString(ctx.now)}.`, `Today is ${dateString(ctx.now)}.`);
  }

  if (/\b(who are you|what are you|your name)\b/.test(lower)) {
    return phrase(
      ctx,
      `i'm thor — your assistant that actually gets you 💫 i can talk, remember stuff about you, set reminders, open apps, and hype you up when needed.`,
      `I'm Thor, your personal assistant. I can chat, remember details you share, set reminders and run quick actions.`,
      `I'm Thor, your personal assistant. I can hold conversations, store notes about you, manage reminders and run quick actions.`,
    );
  }

  if (/\b(what can you do|help|commands|features|capabilities)\b/.test(lower)) {
    return phrase(
      ctx,
      `okay so here's my bag 👜\n\n• talk — just hold the mic and speak\n• remember — "my name is ...", "i like ..."\n• remind — "remind me to call mom at 6pm"\n• timer — "set a timer for 10 minutes"\n• open — "open youtube"\n• status — "what's on my phone"\n\ntry one 👀`,
      `Here's what I can do:\n\n• Voice or text chat\n• Remember details you share ("my name is ...")\n• Reminders ("remind me to call mom at 6pm")\n• Timers ("set a timer for 10 minutes")\n• Quick actions ("open youtube")\n• Device status ("what's on my phone")`,
      `Capabilities:\n\n• Chat by voice or text\n• Store personal details\n• Create reminders\n• Start timers\n• Run quick actions such as opening sites\n• Report device status`,
    );
  }

  if (/\b(thank you|thanks|thx|ty|appreciate)\b/.test(lower)) {
    return pick(
      [
        phrase(ctx, `ofc ${hi} 🫶 that's literally my job`, `You're welcome${name ? `, ${name}` : ""}. Happy to help.`, `You're welcome. Let me know if there's anything else.`),
        phrase(ctx, `anytime bestie 💅`, `Any time.`, `Happy to help.`),
      ],
      seed,
    );
  }

  if (/^(bye|goodbye|see ya|later|gn|good night|goodnight)\b/.test(lower)) {
    return phrase(ctx, `later ${hi} ✌️ i'll be right here`, `Goodbye${name ? `, ${name}` : ""}. Talk soon.`, `Goodbye. I'll be here when you need me.`);
  }

  if (/\b(joke|funny|make me laugh)\b/.test(lower)) {
    return pick(
      [
        phrase(ctx, `why did the phone go to therapy? too many unresolved *notifications* 📱😭`, `Why did the phone go to therapy? It had too many unresolved notifications.`, `Why did the phone go to therapy? It had too many unresolved notifications.`),
        phrase(ctx, `my sleep schedule and my screen time are in a toxic relationship rn 💀`, `My sleep schedule and my screen time are in a complicated relationship.`, `My sleep schedule and screen time are in a complicated relationship.`),
        phrase(ctx, `i told my wifi a joke. no reaction. tough crowd 📶`, `I told my Wi-Fi a joke. No reaction.`, `I told my Wi-Fi a joke. There was no reaction.`),
      ],
      seed,
    );
  }

  if (/\b(sad|depressed|anxious|stressed|tired|exhausted|overwhelmed|lonely|bad day)\b/.test(lower)) {
    return phrase(
      ctx,
      `aw ${hi} 🫂 that sounds heavy. i'm here. want to vent, or should i give you one tiny next step to make it lighter?`,
      `I'm sorry you're feeling that way. I'm here to listen. Would you like to talk it through, or should we pick one small next step?`,
      `I'm sorry to hear that. I'm here to listen. We can talk it through, or I can help you take one small next step.`,
    );
  }

  if (/\b(love you|ily|marry me)\b/.test(lower)) {
    return phrase(ctx, `stop it 😭🫶 you're stuck with me now`, `That's very kind. I'm glad to be here.`, `Thank you. I'm glad to be of help.`);
  }

  if (/\b(weather|temperature|rain)\b/.test(lower)) {
    return phrase(
      ctx,
      `i can't peek outside yet 🌧️ i'm browser-based, so no weather feed. but tell me your city and i'll draft the search for you`,
      `I can't access weather data from here. I can help you look it up, though.`,
      `I don't have weather data access. I can help you search for it.`,
    );
  }

  if (/\b(i'?m bored|bored)\b/.test(lower)) {
    return pick(
      [
        phrase(ctx, `bored?? say less. we could: 1) set a 25-min focus timer, 2) make a random to-do list, 3) just yap. pick one 🎲`, `Bored? We could start a focus timer, make a quick list, or just chat. What sounds good?`, `If you're bored, we could start a focus timer, make a list, or just talk. What would you like?`),
        phrase(ctx, `bored is just your brain asking for side quests 👀 want a random challenge?`, `Boredom usually means you want something engaging. Want a small challenge?`, `Would you like a small task to fill the time?`),
      ],
      seed,
    );
  }

  if (/\b(how old are you|your age|when were you made|who made you)\b/.test(lower)) {
    return phrase(
      ctx,
      `i'm a freshly built assistant, so basically a newborn with wifi 👶📶`,
      `I'm a newly built assistant, so I don't have an age in the usual sense.`,
      `I'm a newly built assistant, so I don't have a conventional age.`,
    );
  }

  const memoryLine = ctx.memory.length
    ? phrase(ctx, `\n\ni still remember: ${ctx.memory.slice(0, 3).map((f) => f.text).join(" • ")}`, `\n\nFor context, I remember: ${ctx.memory.slice(0, 3).map((f) => f.text).join("; ")}.`, "")
    : "";

  const fallbacks = [
    phrase(ctx, `hmm okay "${text}" — tell me more? i'm listening properly 👂`, `Tell me a bit more about "${text}" and I'll help.`, `Could you expand on "${text}"?`),
    phrase(ctx, `noted 📝 so what do you actually want me to do about "${text}"?`, `I've noted "${text}". What would you like me to do next?`, `Noted. What would you like me to do about "${text}"?`),
    phrase(ctx, `i hear you. is "${text}" something i should remember, or are we just talking?`, `Should I remember "${text}", or are we just chatting?`, `Should I store "${text}" as a note?`),
  ];

  return pick(fallbacks, seed) + memoryLine;
}
