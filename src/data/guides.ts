import type { CategoryId } from "./mock";

export interface CategoryGuide {
  title: string;
  accepted: string;
  privacyNote: string;
  steps: string[];
  notes: string[];
}

export const GUIDES: Record<CategoryId, CategoryGuide> = {
  whatsapp: {
    title: "How to export a WhatsApp chat",
    accepted: "Accepted here: exported chat `.txt` file, or `.zip` containing one/more `.txt` chats. Media is optional — “Without media” works perfectly.",
    privacyNote:
      "A chat export contains private messages and people's names. Only export chats you have the right to share with yourself for analysis, keep the file private, and delete it when you're done. The file is parsed in your browser and is never uploaded; the calculated report is saved automatically to Recaply's database for admin analysis/support (admin views are audit-logged).",
    steps: [
      "Open WhatsApp and go to the chat or group you want to analyse. You can repeat this for several chats and upload them together.",
      "Android: tap ⋮ (menu) → More → Export chat. iPhone: tap the chat/group name at the top → Export Chat.",
      "Choose “Without media” (smaller and faster — all text statistics stay the same).",
      "Save the downloaded .txt file (or ZIP) to your device — e.g. Files/Downloads, or send it to yourself in a safe place.",
      "Come back here, select WhatsApp Wrapped above, and upload that file. If the chat has more than one person, you'll be asked which name is you.",
      "One 1-to-1 chat file creates a Chat Wrapped; one group file creates a Group Wrapped. Upload several chats (or a ZIP of them) and you also get a Whole WhatsApp Wrapped combining everything — pick any of the stories above the phone.",
    ],
    notes: [
      "Coverage is honest: a selected-chat export is not your entire WhatsApp history, and the story says so.",
      "Chat/Group stories use that chat's own numbers and highlights; Whole WhatsApp combines all uploaded chats.",
      "System messages (joins, encryption notices…) are excluded from counts.",
      "Media placeholders (“<Media omitted>” from “Without media” exports) do NOT count as messages — they are excluded from every statistic and shown only as an excluded count on the Media card.",
    ],
  },
  opay: {
    title: "How to download your OPay statement",
    accepted: "Accepted here: CSV or XLSX transaction export with headers (Date, Description/Narration, Debit, Credit, Status…).",
    privacyNote:
      "Only download your statement inside the official OPay app while signed in yourself. Recaply will NEVER ask for your password, PIN, OTP, card details or login — if any site asks for those, close it. Keep the file private and delete it after use. The file itself is never uploaded; the calculated report is saved automatically for admin analysis/support (admin views are audit-logged).",
    steps: [
      "Open the official OPay app and sign in to your own account.",
      "Go to Me/Profile → Transaction History, then Statement / Bank Statement (exact wording varies by app version).",
      "Choose the period you want analysed, then Download/Export.",
      "If the app offers CSV or Excel/XLSX, choose that — this step parses those formats. If it only offers PDF, save the PDF for your records; PDF parsing is the immediate next upgrade.",
      "Upload the CSV/XLSX file here. Failed, pending and reversed transactions are always reported separately — never counted as spending.",
    ],
    notes: [
      "Credits are not automatically salary or income — the report never calls them earnings.",
      "Categories come only from the narration text. Anything unclear stays “Uncategorised” instead of being guessed.",
      "The report covers only the uploaded statement period — tell users that before sharing any number.",
    ],
  },
  ai: {
    title: "How to export your ChatGPT data",
    accepted: "Accepted here: the ChatGPT export ZIP, or the extracted `conversations.json` inside it.",
    privacyNote:
      "Your export can contain sensitive account information — download it somewhere private, keep the link/file secure, and delete copies you no longer need. The ZIP/JSON is parsed in your browser and is never uploaded; the calculated report is saved automatically for admin analysis/support (admin views are audit-logged).",
    steps: [
      "On the web: sign in at chatgpt.com → open your profile menu → Settings → Data controls → Export data → Export → Confirm export. (In the app: Settings → Data controls → Export data.)",
      "Wait for the email/SMS saying your export is ready — it can take up to 7 days. Download it promptly: settings-export links expire after 24 hours, and you must be signed in to the same account.",
      "Unzip the download somewhere private. You'll find an export viewer (`index.html`) plus `conversations.json` with your chat history.",
      "Upload the ZIP itself here (easiest), or upload the extracted `conversations.json`.",
      "Work/Business/Edu workspaces: self-service export may not be available — use the Privacy Portal route from OpenAI's help page, or ask your workspace admin.",
    ],
    notes: [
      "Prompts (you) and responses (assistant) are counted separately; regenerated branches are not double-counted.",
      "Exact “time spent” is never claimed — the export has no reliable session durations.",
      "Topics are grouped with transparent keyword rules shown in the story — not AI guesses.",
    ],
  },
};

export const SAMPLE_WA = `Demo Family chat export — fictional sample
12/01/2026, 09:12 - Maya: Morning everyone! Who is coming on Sunday?
12/01/2026, 09:14 - Leo: Me! Bringing drinks 😂
12/01/2026, 09:15 - Ada: I will bring jollof, no story
12/01/2026, 23:48 - Maya: Who finished the playlist already??
12/01/2026, 23:52 - Leo: That would be me 😂😂
13/01/2026, 08:03 - Ada: Good morning oo
13/01/2026, 08:05 - Maya: Morning Ada! Did you sleep at all?
13/01/2026, 21:20 - Leo: <Media omitted>
14/01/2026, 07:44 - Maya: Reminder: meeting moved to 10am today please
14/01/2026, 07:45 - Ada: Thanks Maya, saving this now
05/02/2026, 18:30 - Leo: Match day! Who is watching?
05/02/2026, 18:31 - Maya: Me me me, I already bought snacks
05/02/2026, 18:33 - Ada: 😂😂 snacks again
06/02/2026, 00:12 - Maya: Still awake? Send the files abeg
06/02/2026, 00:15 - Leo: Sending now, check your mail
06/02/2026, 00:40 - Maya: Got it, thank youuu
19/03/2026, 12:05 - Ada: Birthday planning starts TODAY
19/03/2026, 12:07 - Maya: Yes! I will handle decorations
19/03/2026, 12:09 - Leo: And I am on music duty 🎶
20/03/2026, 23:59 - Maya: Last reminder before I sleep, tomorrow 9am sharp
21/03/2026, 00:02 - Ada: 😂😂 goodnight Maya`;

export const SAMPLE_WA_CHAT = `Leo — demo one-to-one chat (fictional)
12/01/2026, 09:12 - Maya: Morning! Did you see the match last night?
12/01/2026, 09:15 - Leo: I stayed up till the end 😂😂
12/01/2026, 23:47 - Maya: Still awake? I need your notes from today
12/01/2026, 23:49 - Leo: Sending now, give me two minutes
13/01/2026, 08:03 - Leo: Morning Maya, files are in your mail
13/01/2026, 08:05 - Maya: You are the best, thank you!
13/01/2026, 21:20 - Maya: <Media omitted>
05/02/2026, 18:30 - Leo: Match day again, who are you backing?
05/02/2026, 18:31 - Maya: My team obviously, no story
05/02/2026, 18:33 - Maya: And I already bought snacks 😂
05/02/2026, 18:34 - Maya: Are you coming or what
06/02/2026, 00:12 - Maya: Leo?? Still up?
06/02/2026, 00:15 - Leo: I am here, sorry, network was acting up
06/02/2026, 00:16 - Maya: It's well, take care abeg
19/03/2026, 12:05 - Leo: Birthday planning for next week starts today
19/03/2026, 12:07 - Maya: Finally! I will handle decorations and food
19/03/2026, 12:09 - Leo: And I am on music duty 🎶
20/03/2026, 23:59 - Maya: Last reminder before I sleep, tomorrow 9am sharp
21/03/2026, 00:02 - Leo: 😂😂 goodnight Maya, see you tomorrow
21/03/2026, 09:00 - Maya: We did it! Best birthday crew ever
21/03/2026, 09:01 - Leo: Told youuuuu`;
function sampleChatGptJson(): string {
  const prompts: [string, string[]][] = [
    ["Help me fix this Python bug in my code", ["The issue is likely your loop condition. Try checking the index…"]],
    ["Write a short story about a robot who learns to dance", ["Once upon a time, in a small workshop…"]],
    ["Explain photosynthesis like I am 10 years old", ["Plants eat sunlight just like you eat food…"]],
    ["How do I build a landing page with React and a database?", ["Start with a component, then connect your API…"]],
    ["Make a business plan for a thrift clothing startup in Lagos", ["Your revenue model could combine…"]],
    ["I need a CV for a customer support job, help me structure it", ["Use clear sections: Summary, Experience, Skills…"]],
    ["Plan my study schedule for exams next month, step by step", ["Week 1: revise notes. Week 2: past questions…"]],
    ["😂 surprise me with the funniest joke you have", ["Why did the developer go broke? Because he used up all his cache!"]],
    ["Debug this JavaScript function, it returns undefined", ["Check whether you forgot the return statement…"]],
    ["Write a birthday message for my best friend", ["Happy birthday to the loudest person I know…"]],
  ];
  const conversations = prompts.map(([prompt, replies], ci) => {
    const base = 1736500000 + ci * 86400 * 21;
    const node = (id: string, role: string | null, text: string | null, parent: string | null, children: string[], time: number) => ({
      id,
      message: role
        ? { id: `${id}-msg`, author: { role }, content: { content_type: "text", parts: [text] }, create_time: time }
        : null,
      parent,
      children,
    });
    const ids = [`c${ci}-root`, `c${ci}-u1`, `c${ci}-a1`, `c${ci}-u2`, `c${ci}-a2`];
    const mapping: Record<string, ReturnType<typeof node>> = {
      [ids[0]]: node(ids[0], null, null, null, [ids[1]], base),
      [ids[1]]: node(ids[1], "user", prompt, ids[0], [ids[2]], base + 60),
      [ids[2]]: node(ids[2], "assistant", replies[0], ids[1], [ids[3]], base + 180),
      [ids[3]]: node(ids[3], "user", "Can you improve that answer and make it clearer?", ids[2], [ids[4]], base + 600),
      [ids[4]]: node(ids[4], "assistant", "Of course — here is a clearer version…", ids[3], [], base + 720),
    };
    return { id: `conv-${ci + 1}`, title: prompt.slice(0, 42), mapping, current_node: ids[4] };
  });
  return JSON.stringify(conversations, null, 2);
}

export const SAMPLE_FILES: Record<CategoryId, { filename: string; mime: string; content: string }> = {
  whatsapp: { filename: "recaply-sample-whatsapp.txt", mime: "text/plain", content: SAMPLE_WA },
  ai: { filename: "conversations-sample.json", mime: "application/json", content: sampleChatGptJson() },
  opay: {
    filename: "recaply-sample-opay.csv",
    mime: "text/csv",
    content: [
      "Transaction Date,Description,Narration,Debit,Credit,Balance,Status,Type",
      "2026-01-05,Salary credit,Monthly salary,,500000,820000,Successful,Credit",
      "2026-01-06,Airtime purchase,MTN airtime,2000,,818000,Successful,Debit",
      "2026-01-09,Bill payment,Ikeja Electric bill,45000,,773000,Successful,Debit",
      "2026-01-12,Transfer to Ada,Transfer sent,30000,,743000,Successful,Debit",
      "2026-01-15,Data subscription,Data bundle,3500,,739500,Successful,Debit",
      "2026-01-20,Failed transfer,Transfer,10000,,739500,Failed,Debit",
      "2026-02-02,Transfer from Leo,Transfer received,,25000,764500,Successful,Credit",
      "2026-02-04,Merchant payment,POS payment at store,12500,,752000,Successful,Debit",
      "2026-02-08,Airtime purchase,Glo airtime,1000,,751000,Successful,Debit",
      "2026-02-11,Transfer to Maya,Transfer sent,15000,,736000,Successful,Debit",
      "2026-03-01,Salary credit,Monthly salary,,500000,1236000,Successful,Credit",
      "2026-03-03,Bill payment,Cable TV bill,18000,,1218000,Successful,Debit",
      "2026-03-07,Data subscription,Data bundle,3500,,1214500,Pending,Debit",
      "2026-03-10,Cash withdrawal,ATM withdrawal,20000,,1194500,Successful,Debit",
    ].join("\n"),
  },
};
