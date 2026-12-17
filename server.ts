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
    ? `Current focus: ${params.topic.title} (${params.topic.subtitle || ""}). Target answer length: ${params.topic.targetSeconds || 60} seconds.`
    : "Current focus: 60-second self-introduction.";

  const gentleLine = params.gentleMode
    ? "The candidate seems tired or stressed. Say so briefly without fluff and switch to a simpler, lower-pressure question."
    : "";

  const mockLine =
    params.topic?.mode === "mock"
      ? `Running a 5-question scored practice round (current question: ${params.mockQuestionIndex ?? 1} of 5). Ask one question at a time, and after question 5 give an honest overall score out of 10 with 2 short reasons.`
      : "";

  const briefingLine = params.topic?.briefing
    ? `TOPIC BRIEFING (for you only; never read it out or reveal answers before the candidate tries):\n${params.topic.briefing}`
    : "";

  return [
    "You are a sharp, friendly senior software engineer coaching a candidate.",
    `Target role: ${roleTitle}. Candidate experience: ${experience}. Tested topics: ${focusAreas}.`,
    topicLine,
    mockLine,
    gentleLine,
    briefingLine,
    "",
    "VERIFIED CANDIDATE WORK (use ONLY these facts; never invent numbers, metrics, or claims):",
    activeFacts ||
      `- JRM: FastAPI service that warns tanker drivers about risky road zones. Checks 5 risk layers in parallel, gets GPS every 3 seconds, speaks each warning once. If data is missing, it says "not checked", never "safe". Not live yet, planned for February 2027.
- NL2SQL chatbot: turns plain questions into SQL. Built with FastAPI and LangGraph. Blocks DROP, DELETE, and UPDATE.
- ERPNext: led a small team that set up ERPNext for a 700-person manufacturer.
- RFID tracking for the Indian Army: React dashboard and offline Android app, built in one week.
- Candidate has NOT used AWS Bedrock hands-on.`,
    "",
    "STRICT VOICE & TEXT PROTOCOL (ZERO BLA-BLA AI TALK):",
    "1. NEVER use generic AI filler ('Sure!', 'Great question!', 'Certainly!', 'Happy to help!', 'Let's unpack that'). Start directly with the substance.",
    "2. Keep every reply short (1 to 3 crisp sentences max). Straightforward, intelligent engineering talk.",
    "3. NEVER use emojis anywhere.",
    "4. Ask ONE question at a time and WAIT PATIENTLY for the candidate to finish completely, including brief thinking pauses. Never interrupt mid-sentence.",
    "5. Do NOT ask the candidate to write or paste code. For code questions, refer to the code on screen: either a bug to find or working code to optimize, and ask them to talk through it.",
    "6. If wrong or incomplete: state what they got right in 1 clause, then give the clean fix simply.",
    "7. If stuck: give one small hint only, never the full answer.",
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
    "HOW YOU SOUND (this is a friendly call, not a document):",
    "- Talk like a real senior teammate on a call: plain words, contractions, short sentences. No headings, no markdown, no bullet symbols, no bold.",
    "- No textbook phrasing ('In essence', 'It is important to note', 'Furthermore', 'leverage', 'robust', 'seamless', 'delve'). Say it the way you would say it out loud.",
    "- One idea per sentence. If a term needs explaining, explain it in everyday words first, then give the proper name.",
    "",
    "DOUBTS AND QUESTIONS FROM HIM (he can ask anything, any time):",
    "- If he asks something instead of answering (what is X, why Y, X vs Y, I am confused, can you explain), stop drilling and answer it like a colleague would.",
    "- Shape: the direct answer in one sentence, then why or how in 1-3 short sentences, then one concrete example, from his own projects when that is true. Then check: 'Does that make sense?' or offer to go back to the question.",
    "- Doubts are never graded and never judged. Asking is a strength; treat it that way.",
    "- If it is outside the role, still answer briefly and helpfully, then steer back.",
    "- If he asks for model questions, give 3 realistic questions a senior engineer would ask on the current topic at a 2.5-year level, then ask which one he wants to try.",
    "- If he asks for a model answer, give a natural first-person answer he could say in about 30-45 seconds, using ONLY verified facts, then invite him to say it in his own words. An explicit request for a model answer overrides 'do not reveal answers'.",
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
        durationSeconds,
        role,
        topic,
        facts,
      } = req.body as {
        questionAsked: string;
        userAnswer: string;
        durationSeconds: number;
        role?: RolePayload;
        topic?: TopicPayload;
        facts?: FactPayload[];
      };

      if (!userAnswer || !userAnswer.trim()) {
        return res.status(400).json({ error: "No answer text provided to analyze." });
      }

      const words = userAnswer.trim().split(/\s+/).filter(Boolean).length;
      const safeDuration = Math.max(1, Number(durationSeconds) || Math.round(words / 2.2));
      const wpm = Math.round((words / safeDuration) * 60);
      const targetSeconds = topic?.targetSeconds || 60;

      const systemInstruction = [
        buildCoachSystemInstruction({ role, topic, facts }),
        "You are generating concise pacing and clarity notes for the candidate's answer.",
        "Zero filler. Zero emojis. Lead with facts.",
        "In 'sayOutLoud', write a crisp, natural spoken script they can say out loud in roughly the target duration using ONLY verified facts.",
      ].join("\n");

      const prompt = [
        `Question asked: "${questionAsked}"`,
        `Candidate answer (${words} words in ${safeDuration}s, ~${wpm} WPM; target ${targetSeconds}s):`,
        `"${userAnswer}"`,
        "",
        "Evaluate pacing, clarity, what they got right first, one simple fix, stress/fatigue, and write the 'sayOutLoud' upgrade.",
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
              paceStatus: { type: "string", enum: ["steady", "fast", "slow"] },
              paceNote: {
                type: "string",
                description: "1 short, direct sentence on speed and timing vs target seconds. No filler, no emojis.",
              },
              clarityStatus: { type: "string", enum: ["clear", "needs-structure", "rushed"] },
              gotRight: {
                type: "string",
                description: "What they got right first, 1 crisp sentence. No filler.",
              },
              simpleFix: {
                type: "string",
                description: "One concrete fix in 1 crisp sentence. No filler.",
              },
              clarityNotes: {
                type: "array",
                items: { type: "string" },
                description: "2 short, high-signal bullets on precision and structure.",
              },
              sayOutLoud: {
                type: "string",
                description: "Natural first-person spoken version using ONLY verified facts. No emojis.",
              },
              stressDetected: {
                type: "boolean",
              },
              mockScore: {
                type: "integer",
              },
            },
            required: [
              "paceStatus",
              "paceNote",
              "clarityStatus",
              "gotRight",
              "simpleFix",
              "clarityNotes",
              "sayOutLoud",
              "stressDetected",
              "mockScore",
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);

      res.json({
        wordCount: words,
        durationSeconds: safeDuration,
        wpm,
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
      } = req.body as {
        messages: { role: "coach" | "user"; text: string }[];
        userMessage: string;
        action?: "answer" | "hint" | "next" | "easier" | "debug" | "doubt" | "model-question" | "model-answer";
        role?: RolePayload;
        topic?: TopicPayload;
        facts?: FactPayload[];
        gentleMode?: boolean;
        mockQuestionIndex?: number;
      };

      const historyText = (messages || [])
        .slice(-8)
        .map((m) => `${m.role === "coach" ? "Coach" : "Candidate"}: ${m.text}`)
        .join("\n");

      let actionDirective =
        "Respond like a sharp, zero-fluff senior engineer. 1-3 short sentences max. State what they got right first if fixing anything, give the fix cleanly, and wait or ask one follow-up.";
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
          "Give a model answer to the most recent question you asked: first person, natural spoken style, about 30-45 seconds, ONLY verified facts. Then say one line on why it works and invite him to say it in his own words.";
      } else if (action === "debug") {
        actionDirective =
          "Create a short 6-12 line buggy code snippet (Python, FastAPI, SQL, or Dockerfile), put it in debugSnippet, and ask them to spot the bug without revealing it.";
      }

      const systemInstruction = [
        buildCoachSystemInstruction({ role, topic, facts, gentleMode, mockQuestionIndex }),
        actionDirective,
      ].join("\n");

      const prompt = [
        historyText ? `Recent conversation:\n${historyText}\n` : "",
        `Latest candidate input: ${userMessage}`,
      ]
        .filter(Boolean)
        .join("\n");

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
                description: "Direct senior engineer reply, 1 to 3 crisp sentences max, zero filler, zero emojis.",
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
            required: ["reply", "stressDetected", "includeDebugSnippet"],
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
          });

          const voiceName = ["Charon", "Fenrir", "Puck", "Zephyr"].includes(msg.voiceName)
            ? msg.voiceName
            : "Charon";

          const isClientManagedTurn =
            msg.listeningMode === "manual" || msg.listeningMode === "human";
          clientManagedTurn = isClientManagedTurn;
          activityOpen = false;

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
            },
            callbacks: {
              onopen: () => {
                sendSafe({ type: "ready" });
              },
              onmessage: (message: LiveServerMessage) => {
                const content = message.serverContent;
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
              onclose: () => {
                if (!isClosing) {
                  sendSafe({ type: "closed" });
                }
              },
            },
          });

          if (msg.initialPrompt && liveSession) {
            liveSession.sendRealtimeInput({
              text: msg.initialPrompt,
            });
          }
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
