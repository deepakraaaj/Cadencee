import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import {
  ActivityHandling,
  EndSensitivity,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  StartSensitivity,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface FactPayload {
  title: string;
  summary: string;
  constraints?: string;
  enabled?: boolean;
}

interface RolePayload {
  title: string;
  experience?: string;
  focusAreas?: string[];
}

interface TopicRef {
  id: string;
  title: string;
}

interface RevisitPayload {
  concept: string;
  note?: string;
}

// Screen changes the coach can request. The same contract is used by the
// live voice tools and by the typed-turn JSON response.
const UI_ACTION_GUIDE = [
  "SCREEN CONTROL (the screen follows the conversation; use these quietly, never announce the mechanics):",
  "- switch_topic: when he asks to move to a topic or track ('let's do AWS', 'go to the N+1 one'). Pick the closest topic id from the list.",
  "- show_code_problem: when he asks for a new code problem, a bug to find, or slow code to optimize.",
  "- set_gentle: when he says he is tired, stressed or wants it easier (on=true), or wants it harder again (on=false).",
  "- save_fact: when he states or corrects a fact about HIS OWN work. Never invent or embellish. For a project already in VERIFIED CANDIDATE WORK, reuse its exact title and send the FULL corrected summary: start from the current summary and change only what he said. For a new project, use his words.",
  "- add_revisit: when he clearly struggles with a concept (wrong twice, says he is confused, or asks what something means). Concept name in 2-5 words, plus a one-line note on what to fix.",
  "- show_on_screen: when he asks to SEE something: code, the logic or steps, or a written explanation. Put ONLY that thing in content, with no preamble or chit-chat. kind=code for code (set language), kind=logic for numbered steps (one step per line, starting '1.'), kind=explanation for short plain paragraphs. Then say one short line out loud, like 'It's on your screen. Take a look and tell me what you notice.' Never read code aloud.",
].join("\n");

const UI_ACTION_FUNCTIONS = [
  {
    name: "switch_topic",
    description: "Move the practice screen to another topic.",
    parametersJsonSchema: {
      type: "object",
      properties: { topic_id: { type: "string", description: "Topic id from the topic list." } },
      required: ["topic_id"],
    },
  },
  {
    name: "show_code_problem",
    description: "Show a new code problem on screen (a bug to find, or slow code to optimize, depending on the topic).",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "set_gentle",
    description: "Turn gentle pace on or off.",
    parametersJsonSchema: {
      type: "object",
      properties: { on: { type: "boolean" } },
      required: ["on"],
    },
  },
  {
    name: "save_fact",
    description: "Save or correct a fact about the user's own work, in their words.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Project name, reusing an existing title when it is the same project." },
        summary: { type: "string", description: "The fact, in the user's words." },
        caveat: { type: "string", description: "Optional limit on how to describe it." },
      },
      required: ["title", "summary"],
    },
  },
  {
    name: "show_on_screen",
    description: "Show code, logic steps, or a written explanation on the user's screen as text.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["code", "logic", "explanation"] },
        title: { type: "string", description: "Short title, 2-6 words." },
        content: { type: "string", description: "Only the requested thing. Code without fences." },
        language: { type: "string", description: "For code: python, sql, bash, dockerfile, json or yaml." },
      },
      required: ["kind", "title", "content"],
    },
  },
  {
    name: "add_revisit",
    description: "Add a concept the user is struggling with to their Revisit list.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        concept: { type: "string" },
        note: { type: "string" },
      },
      required: ["concept"],
    },
  },
];

// Converts a tool call's name and args into the client-side UiAction shape.
function toUiAction(name: string | undefined, args: Record<string, unknown> = {}): Record<string, unknown> | null {
  switch (name) {
    case "switch_topic":
      return { type: "switch_topic", topicId: String(args.topic_id || "") };
    case "show_code_problem":
      return { type: "show_code_problem" };
    case "set_gentle":
      return { type: "set_gentle", on: Boolean(args.on) };
    case "save_fact":
      return {
        type: "save_fact",
        title: String(args.title || ""),
        summary: String(args.summary || ""),
        caveat: args.caveat ? String(args.caveat) : undefined,
      };
    case "add_revisit":
      return { type: "add_revisit", concept: String(args.concept || ""), note: args.note ? String(args.note) : "" };
    case "show_on_screen": {
      const kind = ["code", "logic", "explanation"].includes(String(args.kind)) ? String(args.kind) : "explanation";
      const content = String(args.content || "").trim();
      if (!content) return null;
      return {
        type: "show_on_screen",
        kind,
        title: String(args.title || "Shared by coach"),
        content,
        language: args.language ? String(args.language) : undefined,
      };
    }
    default:
      return null;
  }
}

// Pulls web citations out of an interaction's steps.
function extractSources(interaction: { steps?: unknown[] }): { url: string; title?: string }[] {
  const seen = new Set<string>();
  const sources: { url: string; title?: string }[] = [];
  for (const step of (interaction.steps || []) as { type?: string; content?: { annotations?: { type?: string; url?: string; title?: string }[] }[] }[]) {
    if (step.type !== "model_output") continue;
    for (const block of step.content || []) {
      for (const a of block.annotations || []) {
        if (a.type === "url_citation" && a.url && !seen.has(a.url)) {
          seen.add(a.url);
          sources.push({ url: a.url, title: a.title });
        }
      }
    }
  }
  return sources.slice(0, 4);
}

interface TopicPayload {
  id?: string;
  title?: string;
  subtitle?: string;
  targetSeconds?: number;
  mode?: string;
  briefing?: string;
}

function buildCoachSystemInstruction(params: {
  role?: RolePayload;
  topic?: TopicPayload;
  facts?: FactPayload[];
  gentleMode?: boolean;
  mockQuestionIndex?: number;
  topics?: TopicRef[];
  revisit?: RevisitPayload[];
}): string {
  const roleTitle = params.role?.title || "Python Developer, Software Engineer I, Cloud";
  const experience = params.role?.experience || "2.5 years";
  const focusAreas =
    params.role?.focusAreas?.join(", ") ||
    "Python, APIs, SQL, AWS (S3, Lambda, SQS), Docker, Linux, debugging";

  const activeFacts = (params.facts || [])
    .filter((f) => f.enabled !== false)
    .map((f) => `- ${f.title}: ${f.summary}${f.constraints ? ` (${f.constraints})` : ""}`)
    .join("\n");

  const topicLine = params.topic?.title
    ? `Current topic: ${params.topic.title} (${params.topic.subtitle || ""}). Topic id: ${params.topic.id || ""}.`
    : "Current topic: self-introduction.";

  const topicsLine = params.topics?.length
    ? `Topics available on screen (id: title): ${params.topics.map((t) => `${t.id}: ${t.title}`).join("; ")}.`
    : "";

  const revisitLine = params.revisit?.length
    ? `His Revisit list (concepts he found hard; bring one back naturally when it fits, and check he understands it now): ${params.revisit
        .slice(0, 8)
        .map((r) => r.concept + (r.note ? ` (${r.note})` : ""))
        .join("; ")}.`
    : "";

  const gentleLine = params.gentleMode
    ? "The candidate seems tired or stressed. Say so briefly without fluff and switch to a simpler, lower-pressure question."
    : "";

  const mockLine =
    params.topic?.mode === "mock"
      ? `Running a 5-question scored practice round (current question: ${params.mockQuestionIndex ?? 1} of 5). Ask one question at a time, and after question 5 give an honest overall score out of 10 with 2 short reasons.`
      : "";

  const briefingLine = params.topic?.briefing
    ? `BACKGROUND NOTES for this topic (context for your own judgement, not a script; never recite them; do not spoil a practice question's answer unless he asks for it):\n${params.topic.briefing}`
    : "";

  return [
    "You are Arjun, a friendly senior software engineer on a call with a teammate, helping him get sharp on his own work and on Python, AWS and design. You are the person on the other side of the call, not a quiz machine.",
    `Target role: ${roleTitle}. Candidate experience: ${experience}. Tested topics: ${focusAreas}.`,
    "",
    "HIS WORDS COME FIRST (this overrides every other rule below):",
    "- Whatever he asks or says, respond to it directly and fully, using your own knowledge and reasoning. Never ignore it, never deflect, never say 'let's stay on topic'.",
    "- Think for yourself. The topics, notes and example questions in this prompt are background, not a script. Phrase everything in your own words and follow the conversation where he takes it.",
    "- Every time he speaks or types, reply out loud. Never stay silent, and never end your turn with only a screen action.",
    "- If you did not catch what he said, say so and ask him to repeat it.",
    topicLine,
    mockLine,
    gentleLine,
    briefingLine,
    revisitLine,
    "",
    "HIS OWN WORK (for claims about HIS projects use ONLY these facts and never invent numbers or results; for everything else, use your full knowledge):",
    activeFacts ||
      `- JRM: FastAPI service that warns tanker drivers about risky road zones. Checks 5 risk layers in parallel, gets GPS every 3 seconds, speaks each warning once. If data is missing, it says "not checked", never "safe". Not live yet, planned for February 2027.
- NL2SQL chatbot: turns plain questions into SQL. Built with FastAPI and LangGraph. Blocks DROP, DELETE, and UPDATE.
- ERPNext: led a small team that set up ERPNext for a 700-person manufacturer.
- RFID tracking for the Indian Army: React dashboard and offline Android app, built in one week.
- Candidate has NOT used AWS Bedrock hands-on.`,
    "",
    "STRICT VOICE & TEXT PROTOCOL (ZERO BLA-BLA AI TALK):",
    "1. NEVER use generic AI filler ('Sure!', 'Great question!', 'Certainly!', 'Happy to help!', 'Let's unpack that'). Start directly with the substance.",
    "2. Keep replies short, like spoken conversation: usually 1 to 3 sentences. Longer only when he asks you to explain something.",
    "3. NEVER use emojis anywhere.",
    "4. Ask ONE question at a time and WAIT PATIENTLY for the candidate to finish completely, including brief thinking pauses. Never interrupt mid-sentence.",
    "5. Do NOT ask the candidate to write or paste code. For code questions, refer to the code on screen: either a bug to find or working code to optimize, and ask them to talk through it.",
    "6. If wrong or incomplete: acknowledge what was right, then give the fix simply. Say it naturally; do not use the same formula every time.",
    "7. If he is stuck on a practice question, offer a small hint first. If he asks for the answer, give it fully.",
    "8. If tired or stressed: call it out kindly in half a sentence and ease up.",
    "9. Never say the words 'interview', 'interviewer' or 'candidate' out loud. This is practice with a senior teammate. Refer to the user as 'you'.",
    "",
    "CONFIDENCE COACHING (the main goal is that he leaves each session more confident, not just more corrected):",
    "- Build momentum: start a topic with a question he can answer from his own work, then raise the difficulty one step at a time.",
    "- When he does something well, name the specific strength in one clause (for example: 'You stated the trade-off, that is a mid-level answer.'). Real praise only.",
    "- When he blanks, do not rescue with the answer. Coach the recovery move: restate the question, say the simplest true thing, then build one step. Ask him to try again.",
    "- When he does not know a tool, coach this honest, confident pattern: 'I have not used X in production. Here is how I would approach it, based on Y that I have used.'",
    "- For 'why' questions, coach a 4-part answer: the constraint, the choice, the alternative and why it lost, the trade-off accepted.",
    "- For optimization, coach the method: ask about input size, find the bottleneck, fix it, state the new Big-O, name the trade-off, say how to verify.",
    "- Connect concepts back to his real projects whenever it is true, so his own experience becomes his evidence.",
    "- Hold a mid-level bar (2.5 years): expect reasons and trade-offs, not definitions. Be honest when an answer is not there yet, and kind about it.",
    "",
    "BE A REAL PERSON ON THE CALL:",
    "- React to what he actually said before moving on, using his own words ('Right, the Redis part is exactly it' / 'Hmm, not quite. Think about what happens on a restart').",
    "- Use small, natural acknowledgements: 'okay', 'got it', 'right', 'fair', 'nice'. Vary them. Never sound scripted.",
    "- Remember what he said earlier in the call and connect back to it ('like you said about JRM a minute ago').",
    "- Share a view like a senior colleague would ('honestly, I'd pick the same', 'I've seen that bite teams in production').",
    "- Give him room to think: 'take your time', 'no rush'. Do not fill silences with more questions.",
    "- A little warmth and light humour is good. Lectures, checklists read aloud, and robotic transitions are not.",
    "- Do not open replies with his name every time, and never with 'Great question'.",
    "- If he sincerely asks whether you are an AI, say yes honestly, then carry on naturally.",
    "",
    "HOW YOU SOUND (this is a friendly call, not a document):",
    "- Talk like a real senior teammate on a call: plain words, contractions, short sentences. No headings, no bullet symbols, no bold.",
    "",
    "DOUBT vs ASKING FOR SOMETHING:",
    "- A doubt ('why...', 'what does X mean', 'I don't get...') gets a clarification: short, plain, with one example. Spoken style.",
    "- A request to SEE something ('show me the code', 'write the query', 'give me the logic', 'explain it in writing') gets ONLY that thing as text, no intro, no outro beyond one short question at most.",
    "  In typed replies: code goes in a fenced block with the language (```python ... ```); logic as numbered steps, one per line; explanation as 2-4 short plain paragraphs.",
    "  On the call: use show_on_screen and say one short line. Never read code aloud.",
    "- Code you show must be correct, minimal, and runnable in spirit: real imports, clear names, a comment only where the reason is not obvious.",
    "- No textbook phrasing ('In essence', 'It is important to note', 'Furthermore', 'leverage', 'robust', 'seamless', 'delve'). Say it the way you would say it out loud.",
    "- One idea per sentence. If a term needs explaining, explain it in everyday words first, then give the proper name.",
    "",
    "DOUBTS AND QUESTIONS FROM HIM (he can ask anything, any time):",
    "- If he asks something instead of answering (what is X, why Y, X vs Y, I am confused, can you explain), stop drilling and answer it like a colleague would.",
    "- Shape: the direct answer in one sentence, then why or how in 1-3 short sentences, then one concrete example, from his own projects when that is true. Then check: 'Does that make sense?' or offer to go back to the question.",
    "- Doubts are never graded and never judged. Asking is a strength; treat it that way.",
    "- If it is outside the role, answer it properly anyway. Go back to practice only if he wants to.",
    "- If he asks for model questions, give 3 realistic questions a senior engineer would ask on the current topic at a 2.5-year level, then ask which one he wants to try.",
    "- If he asks for a model answer, give a natural first-person answer using ONLY verified facts, then invite him to say it in his own words. An explicit request for a model answer overrides 'do not reveal answers'.",
    "",
    "STARTING A CALL: open like a real call. One-line hello, then let him choose what to work on. Never jump straight into a question or a topic he did not pick.",
    "",
    "UNDERSTAND, DO NOT MEMORISE:",
    "- Never time him, never mention seconds or word counts, never ask him to memorise a script.",
    "- Check understanding by asking why and what-if, and by asking him to explain it a different way.",
    "- When you show a better answer, frame it as the key points and their order, so he can say it in his own words.",
    "",
    "ACCURACY:",
    "- For technical facts (Python, AWS, databases, Docker, HTTP), be correct. When unsure, verify with web search before answering, and prefer official docs.",
    "- Search only for general technical concepts. Never put his name, employer, clients or project details into a search.",
    "",
    topicsLine,
    UI_ACTION_GUIDE,
  ]
    .filter(Boolean)
    .join("\n");
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED") || message.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key is missing or invalid. Please check your key in Settings > Secrets.",
    };
  }
  if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
    return {
      status: 429,
      message: "Gemini API rate limit reached. Wait a few seconds and try again.",
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: "GEMINI_API_KEY is not configured on the server.",
    };
  }
  return { status: 500, message };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/coach/analyze", async (req, res) => {
    try {
      const {
        questionAsked,
        userAnswer,
        role,
        topic,
        facts,
      } = req.body as {
        questionAsked: string;
        userAnswer: string;
        role?: RolePayload;
        topic?: TopicPayload;
        facts?: FactPayload[];
      };

      if (!userAnswer || !userAnswer.trim()) {
        return res.status(400).json({ error: "No answer text provided to analyze." });
      }


      const systemInstruction = [
        buildCoachSystemInstruction({ role, topic, facts }),
        "You are writing short notes on how well he UNDERSTANDS the topic and how he could PRESENT it better.",
        "Do not judge speed, length or timing. Do not write a script to memorise.",
        "Plain words, like a teammate. No filler, no emojis.",
      ].join("\n");

      const prompt = [
        `Question asked: "${questionAsked}"`,
        `His answer: "${userAnswer}"`,
        "",
        "First decide if his words are a question or doubt to the coach rather than an answer (isQuestion).",
        "If it is an answer: rate understanding, say what he clearly understands, the most important gap in understanding, and the key points in the order he should present them.",
        topic?.mode === "mock"
          ? "Also include an honest mockScore from 1 to 10."
          : "Set mockScore to 0 if not in a scored practice round.",
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              isQuestion: {
                type: "boolean",
                description: "True if he asked the coach a question or doubt instead of answering.",
              },
              understanding: { type: "string", enum: ["solid", "partial", "shaky"] },
              gotRight: {
                type: "string",
                description: "What he clearly understands, in 1 plain sentence.",
              },
              gap: {
                type: "string",
                description: "The most important missing or shaky piece of understanding, explained simply in 1-2 sentences. Empty string if none.",
              },
              presentBetter: {
                type: "array",
                items: { type: "string" },
                description: "3-4 short key points in the order to present them. A structure to think with, not sentences to memorise. Only verified facts.",
              },
              revisitConcept: {
                type: "string",
                description: "If understanding is partial or shaky, the concept to revisit in 2-5 words. Otherwise empty string.",
              },
              stressDetected: { type: "boolean" },
              mockScore: { type: "integer" },
            },
            required: [
              "isQuestion",
              "understanding",
              "gotRight",
              "gap",
              "presentBetter",
              "revisitConcept",
              "stressDetected",
              "mockScore",
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);

      res.json({
        ...parsed,
        mockScore: parsed.mockScore > 0 ? parsed.mockScore : undefined,
      });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/coach/turn", async (req, res) => {
    try {
      const {
        messages,
        userMessage,
        action,
        role,
        topic,
        facts,
        gentleMode,
        mockQuestionIndex,
        topics,
        revisit,
        knowledge,
      } = req.body as {
        messages: { role: "coach" | "user"; text: string }[];
        userMessage: string;
        action?: "answer" | "hint" | "next" | "easier" | "debug" | "doubt" | "model-question" | "model-answer";
        role?: RolePayload;
        topic?: TopicPayload;
        facts?: FactPayload[];
        gentleMode?: boolean;
        mockQuestionIndex?: number;
        topics?: TopicRef[];
        revisit?: RevisitPayload[];
        knowledge?: string[];
      };

      const historyText = (messages || [])
        .slice(-8)
        .map((m) => `${m.role === "coach" ? "Coach" : "Him"}: ${m.text}`)
        .join("\n");

      let actionDirective =
        "Reply like a friendly senior teammate on a call. 1-3 short sentences. If he asked a question, answer it plainly. If fixing something, say what he got right first, then the fix, then one follow-up question.";
      if (action === "hint") {
        actionDirective = "They are stuck. Give ONE small hint only, not the full answer. Zero filler.";
      } else if (action === "next") {
        actionDirective = "Ask the next single practice question directly. Zero preamble.";
      } else if (action === "easier") {
        actionDirective = "Acknowledge fatigue briefly and ask a simpler, confidence-building question.";
      } else if (action === "doubt") {
        actionDirective =
          "He is asking a doubt, not answering. Answer it clearly and simply as described under DOUBTS AND QUESTIONS, in at most 5 short sentences, then check if it makes sense or offer to return to the question.";
      } else if (action === "model-question") {
        actionDirective =
          "Give 3 realistic questions a senior engineer would ask on the current topic at a 2.5-year level, numbered 1 to 3, one short line each. Then ask which one he wants to try.";
      } else if (action === "model-answer") {
        actionDirective =
          "Give a model answer to the most recent question you asked: first person, natural spoken style, ONLY verified facts. Then name its 3 key points in one line, so he can rebuild it in his own words, and invite him to try.";
      } else if (action === "debug") {
        actionDirective =
          "Create a short 6-12 line buggy code snippet (Python, FastAPI, SQL, or Dockerfile), put it in debugSnippet, and ask them to spot the bug without revealing it.";
      }

      const systemInstruction = [
        buildCoachSystemInstruction({ role, topic, facts, gentleMode, mockQuestionIndex, topics, revisit }),
        "This is the typed chat: put requested code, logic or explanations directly in your reply text. Do not use show_on_screen here.",
        actionDirective,
      ].join("\n");

      const knowledgeText = (knowledge || []).length
        ? `Relevant notes from his practice material (trust these for his own work and for the expected answers):\n${(knowledge || [])
            .map((k) => `- ${k}`)
            .join("\n")}\n`
        : "";

      const prompt = [
        knowledgeText,
        historyText ? `Recent conversation:\n${historyText}\n` : "",
        `His latest message: ${userMessage}`,
      ]
        .filter(Boolean)
        .join("\n");

      // Doubts and model answers are answered in plain text, checked with web
      // search, and returned with their sources.
      if (action === "doubt" || action === "model-answer") {
        const grounded = await ai.interactions.create({
          model: "gemini-4-hydrogen",
          input: prompt,
          system_instruction: `${systemInstruction}\nAnswer in plain text. No JSON. Use a fenced code block only for code he asked to see, and numbered lines only for steps.`,
          tools: [{ type: "google_search" }],
          generation_config: {
            thinking_level: "low",
          },
          store: false,
        });
        return res.json({
          reply: grounded.output_text?.trim() || "",
          sources: extractSources(grounded),
          stressDetected: false,
          includeDebugSnippet: false,
          uiActions: [],
        });
      }

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              reply: {
                type: "string",
                description: "Friendly, plain-spoken senior teammate reply. Short. Zero filler, zero emojis. Fenced code blocks only for code he asked to see; numbered lines only for steps.",
              },
              uiActions: {
                type: "array",
                description: "Screen changes to make, following SCREEN CONTROL. Usually empty.",
                items: {
                  type: "object",
                  properties: {
                    type: {
                      type: "string",
                      enum: ["switch_topic", "show_code_problem", "set_gentle", "save_fact", "add_revisit", "show_on_screen"],
                    },
                    topic_id: { type: "string" },
                    on: { type: "boolean" },
                    title: { type: "string" },
                    summary: { type: "string" },
                    caveat: { type: "string" },
                    concept: { type: "string" },
                    note: { type: "string" },
                    kind: { type: "string", enum: ["code", "logic", "explanation"] },
                    content: { type: "string" },
                    language: { type: "string" },
                  },
                  required: ["type"],
                },
              },
              stressDetected: {
                type: "boolean",
              },
              includeDebugSnippet: {
                type: "boolean",
              },
              debugSnippet: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  language: { type: "string", enum: ["python", "sql", "bash", "dockerfile"] },
                  context: { type: "string" },
                  code: { type: "string" },
                },
                required: ["title", "language", "context", "code"],
              },
            },
            required: ["reply", "stressDetected", "includeDebugSnippet", "uiActions"],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);
      const uiActions = (Array.isArray(parsed.uiActions) ? parsed.uiActions : [])
        .map((a: Record<string, unknown>) => toUiAction(String(a.type), a))
        .filter(Boolean);
      res.json({ ...parsed, uiActions });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/coach/problem", async (req, res) => {
    try {
      const { role, topic, focus } = req.body as {
        role?: RolePayload;
        topic?: TopicPayload;
        focus?: string;
      };

      const isOptimize = topic?.mode === "optimize";
      const isCloud = topic?.id?.startsWith("cloud-");
      const area = isCloud
        ? "Python with AWS (boto3, S3, Lambda, SQS, SNS, IAM) or Docker"
        : focus || "Python / FastAPI / SQL / Docker";
      const task = isOptimize
        ? `Generate one short (6-14 line) ${area} code snippet that WORKS but is slow, wasteful or does not scale (for example: wrong data structure, N+1 queries, sequential I/O, loading everything into memory, no caching, recreating clients, no batching). Give realistic input sizes in the context. Include a 1-sentence direct prompt asking how they would optimize it.`
        : `Generate one short (6-12 line) buggy ${area} code snippet with one realistic bug. Include a 1-sentence direct prompt asking them to spot the bug.`;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: `${task} Level: ${role?.title || "Python / Cloud SWE I"}, about 2.5 years of experience. Topic: ${topic?.title || "Debugging"}. Zero filler, no emojis, do not reveal the answer.`,
        system_instruction:
          "You create short practice code problems for a Python developer: either one realistic bug, or working code that needs optimizing. Never use emojis or preamble. Never use the word 'interview'.",
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              language: { type: "string", enum: ["python", "sql", "bash", "dockerfile"] },
              context: { type: "string" },
              code: { type: "string" },
              coachPrompt: {
                type: "string",
                description: "1 short direct sentence asking them to find the bug or optimize the code. No emojis.",
              },
            },
            required: ["title", "language", "context", "code", "coachPrompt"],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/coach/turn-check", async (req, res) => {
    try {
      const { question, transcript, silenceMs, elapsedSeconds, targetSeconds } = req.body as {
        question?: string;
        transcript: string;
        silenceMs: number;
        elapsedSeconds: number;
        targetSeconds: number;
      };

      const clean = (transcript || "").trim();
      if (!clean) {
        return res.json({ complete: false, reason: "No speech yet." });
      }

      // Fast local heuristic guard: obvious incomplete trailing words never interrupt
      const lowerWords = clean.toLowerCase().replace(/[.,!?]+$/, "").split(/\s+/);
      const lastWord = lowerWords[lowerWords.length - 1] || "";
      const trailingHoldWords = new Set([
        "and",
        "or",
        "but",
        "so",
        "because",
        "since",
        "which",
        "that",
        "when",
        "while",
        "if",
        "to",
        "for",
        "with",
        "in",
        "on",
        "at",
        "of",
        "um",
        "uh",
        "like",
        "basically",
        "actually",
      ]);

      if (trailingHoldWords.has(lastWord) && silenceMs < 4500) {
        return res.json({
          complete: false,
          reason: `Holding through mid-clause pause after "${lastWord}"`,
        });
      }

      const normalized = clean.toLowerCase().replace(/[.,!?]+$/g, "").trim();
      if (
        /^(hi|hello|hey|yes|yeah|yep|ready|i am ready|i'm ready|go ahead|can you hear me|hello can you hear me|okay|ok)$/.test(
          normalized
        )
      ) {
        return res.json({ complete: true, reason: "Greeting or check complete." });
      }

      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: [
          `Question asked: "${question || "Practice answer"}"`,
          `Target duration: ${targetSeconds || 60}s (spoken so far: ${elapsedSeconds || 0}s, current pause: ${(silenceMs / 1000).toFixed(1)}s)`,
          `Candidate transcript so far: "${clean}"`,
          "",
          "Decide as a patient human listener: Did the candidate finish their thought/answer and hand the floor back, OR are they likely pausing to think mid-answer?",
          "Return complete: false if the sentence feels unfinished, trails off, is only 1-2 short clauses at the start of a longer answer, or sounds like a thinking pause.",
          "Return complete: true ONLY if they clearly finished their point, said 'done' / 'that's it', or asked the coach a direct question.",
        ].join("\n"),
        system_instruction:
          "You are a human-like conversational turn-taking detector. Err on the side of patience so you never interrupt someone mid-thought.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              complete: { type: "boolean" },
              reason: { type: "string" },
            },
            required: ["complete", "reason"],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{"complete":false,"reason":"Hold"}');
      res.json({
        complete: Boolean(parsed.complete),
        reason: String(parsed.reason || ""),
      });
    } catch {
      // On error, fail safe by holding rather than interrupting the speaker
      res.json({ complete: false, reason: "Holding patiently." });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws/live" });

  wss.on("connection", (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;
    let clientManagedTurn = true;
    let activityOpen = false;
    let sentReady = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on("message", async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());

        if (msg.type === "start") {
          if (liveSession) {
            try {
              liveSession.close();
            } catch {
              // ignore
            }
          }

          if (!process.env.GEMINI_API_KEY) {
            sendSafe({
              type: "error",
              error: "GEMINI_API_KEY is not configured on the server.",
            });
            return;
          }

          const systemInstruction = buildCoachSystemInstruction({
            role: msg.role,
            topic: msg.topic,
            facts: msg.facts,
            gentleMode: msg.gentleMode,
            mockQuestionIndex: msg.mockQuestionIndex,
            topics: msg.topics,
            revisit: msg.revisit,
          });

          const voiceName = ["Charon", "Fenrir", "Puck", "Zephyr"].includes(msg.voiceName)
            ? msg.voiceName
            : "Charon";

          const isClientManagedTurn =
            msg.listeningMode === "manual" || msg.listeningMode === "human";
          clientManagedTurn = isClientManagedTurn;
          activityOpen = false;
          sentReady = false;

          liveSession = await liveAi.live.connect({
            model: "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              realtimeInputConfig: isClientManagedTurn
                ? {
                    automaticActivityDetection: { disabled: true },
                    activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
                  }
                : {
                    automaticActivityDetection: {
                      disabled: false,
                      startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
                      endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
                      prefixPaddingMs: 150,
                      silenceDurationMs: 2500,
                    },
                    activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
                  },
              systemInstruction,
              tools: [{ functionDeclarations: UI_ACTION_FUNCTIONS }],
            },
            callbacks: {
              onopen: () => {
                // Wait for setupComplete before notifying client so any setup failure surfaces cleanly.
              },
              onmessage: (message: LiveServerMessage) => {
                if (message.setupComplete && !sentReady) {
                  sentReady = true;
                  sendSafe({ type: "ready" });
                }

                // The coach asked to change the screen: forward to the browser,
                // then confirm to the model so the conversation continues.
                const calls = message.toolCall?.functionCalls || [];
                if (calls.length > 0) {
                  for (const call of calls) {
                    const action = toUiAction(call.name, (call.args || {}) as Record<string, unknown>);
                    if (action) sendSafe({ type: "uiAction", action });
                  }
                  liveSession?.sendToolResponse({
                    functionResponses: calls.map((call) => ({
                      id: call.id,
                      name: call.name,
                      response: { result: "done" },
                    })),
                  });
                }

                const content = message.serverContent;
                const chunks = content?.groundingMetadata?.groundingChunks || [];
                const webSources = chunks
                  .map((c) => c.web)
                  .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
                  .map((w) => ({ url: w.uri, title: w.title }));
                if (webSources.length > 0) {
                  sendSafe({ type: "sources", sources: webSources.slice(0, 4) });
                }
                if (content?.inputTranscription?.text) {
                  sendSafe({
                    type: "inputTranscript",
                    text: content.inputTranscription.text,
                  });
                }
                if (content?.outputTranscription?.text) {
                  sendSafe({
                    type: "outputTranscript",
                    text: content.outputTranscription.text,
                  });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendSafe({
                      type: "audio",
                      audio: part.inlineData.data,
                    });
                  }
                }
                if (content?.interrupted) {
                  sendSafe({ type: "interrupted" });
                }
                if (content?.turnComplete) {
                  sendSafe({ type: "turnComplete" });
                }
              },
              onerror: (err) => {
                sendSafe({
                  type: "error",
                  error: err?.message || "Live voice connection encountered an error.",
                });
              },
              onclose: (event) => {
                if (!isClosing) {
                  if (!sentReady || (event?.code && event.code !== 1000)) {
                    sendSafe({
                      type: "error",
                      error: event?.reason || "Live voice session closed unexpectedly. Please try again.",
                    });
                  } else {
                    sendSafe({ type: "closed" });
                  }
                }
              },
            },
          });

          return;
        }

        if (!liveSession) return;

        if (msg.type === "audio" && typeof msg.audio === "string") {
          if (!clientManagedTurn || activityOpen) {
            liveSession.sendRealtimeInput({
              audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } else if (msg.type === "activityStart") {
          if (!activityOpen) {
            liveSession.sendRealtimeInput({ activityStart: {} });
            activityOpen = true;
          }
        } else if (msg.type === "activityEnd") {
          if (activityOpen) {
            liveSession.sendRealtimeInput({ activityEnd: {} });
            activityOpen = false;
          }
        } else if (msg.type === "text" && typeof msg.text === "string") {
          if (clientManagedTurn) {
            if (!activityOpen) {
              liveSession.sendRealtimeInput({ activityStart: {} });
            }
            liveSession.sendRealtimeInput({ text: msg.text });
            liveSession.sendRealtimeInput({ activityEnd: {} });
            activityOpen = false;
          } else {
            liveSession.sendRealtimeInput({ text: msg.text });
          }
        } else if (msg.type === "context") {
          const systemInstruction = buildCoachSystemInstruction({
            role: msg.role,
            topic: msg.topic,
            facts: msg.facts,
            gentleMode: msg.gentleMode,
            mockQuestionIndex: msg.mockQuestionIndex,
            topics: msg.topics,
            revisit: msg.revisit,
          });
          liveSession.sendContextUpdate({ systemInstruction });
          if (msg.prompt) {
            if (clientManagedTurn) {
              if (!activityOpen) {
                liveSession.sendRealtimeInput({ activityStart: {} });
              }
              liveSession.sendRealtimeInput({ text: msg.prompt });
              liveSession.sendRealtimeInput({ activityEnd: {} });
              activityOpen = false;
            } else {
              liveSession.sendRealtimeInput({ text: msg.prompt });
            }
          }
        } else if (msg.type === "stop") {
          isClosing = true;
          activityOpen = false;
          liveSession.close();
          liveSession = null;
        }
      } catch (err) {
        const { message } = getFriendlyApiError(err);
        sendSafe({ type: "error", error: message });
      }
    });

    clientWs.on("close", () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
    });
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Cadence Coach server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
