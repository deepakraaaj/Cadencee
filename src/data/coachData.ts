import { DebugSnippet, PlanDayId, PlanTopic, ProjectFact, RoleProfile } from '../types/coach';

export const DEFAULT_ROLES: RoleProfile[] = [
  {
    id: 'python-swe1-cloud',
    title: 'Python Developer · Software Engineer I · Cloud',
    shortLabel: 'Python / SWE I / Cloud',
    experience: '2.5 years',
    focusAreas: ['Python', 'APIs', 'SQL', 'AWS (S3, Lambda, SQS)', 'Docker', 'Linux', 'Debugging'],
    description:
      'Primary target interview covering FastAPI services, SQL safety, AWS event pipelines, Docker, Linux, and live debugging.',
  },
  {
    id: 'backend-fastapi',
    title: 'Backend Engineer · FastAPI & Data Systems',
    shortLabel: 'FastAPI Backend',
    experience: '2.5 years',
    focusAreas: ['Python', 'FastAPI', 'Async I/O', 'PostgreSQL', 'LangGraph', 'Debugging'],
    description:
      'Focused drill on concurrent API design, schema safety, error handling, and production debugging.',
  },
  {
    id: 'cloud-ops-associate',
    title: 'Cloud & Platform Engineer I',
    shortLabel: 'Cloud & Docker',
    experience: '2.5 years',
    focusAreas: ['AWS S3', 'AWS Lambda', 'AWS SQS', 'Docker', 'Linux', 'APIs'],
    description:
      'Event-driven AWS architecture, queue retries, container troubleshooting, and Linux diagnostics.',
  },
  {
    id: 'custom',
    title: 'Custom Role',
    shortLabel: 'Custom Role',
    experience: '2.5 years',
    focusAreas: ['Python', 'APIs', 'SQL', 'Cloud'],
    description: 'Customize the target job title and tested skills for any upcoming interview.',
  },
];

export const DEFAULT_PROJECT_FACTS: ProjectFact[] = [
  {
    id: 'jrm',
    title: 'JRM (Journey Risk Management)',
    summary:
      'A FastAPI service that warns tanker drivers about risky road zones. It checks 5 risk layers in parallel, gets GPS every 3 seconds, and speaks each warning once. If data is missing, it says "not checked", never "safe".',
    constraints: 'Not live yet, planned for February 2027.',
    enabled: true,
  },
  {
    id: 'nl2sql',
    title: 'NL2SQL Chatbot',
    summary:
      'Turns plain questions into SQL. Built with FastAPI and LangGraph. It blocks DROP, DELETE, and UPDATE.',
    constraints: 'Read-only query safety enforced.',
    enabled: true,
  },
  {
    id: 'erpnext',
    title: 'ERPNext Rollout',
    summary: 'Led a small team that set up ERPNext for a 700-person manufacturer.',
    constraints: 'Do not invent percentages or unverified metrics.',
    enabled: true,
  },
  {
    id: 'army-rfid',
    title: 'RFID Tracking for the Indian Army',
    summary: 'React dashboard and offline Android app, built in one week.',
    constraints: 'Keep claims strictly to React dashboard, offline Android app, and one-week build.',
    enabled: true,
  },
];

export const STRICT_GUARDRAILS = [
  'Never make up numbers, latency figures, or claims not in the verified project facts.',
  'Never claim hands-on experience with AWS Bedrock.',
  'JRM is not live yet—it is planned for February 2027.',
  'Zero fluff or filler. Keep every coach reply short, direct, and emoji-free.',
];

export const PLAN_DAYS: { id: PlanDayId; label: string; summary: string }[] = [
  {
    id: 'today',
    label: 'Today',
    summary: 'Self-intro, explaining JRM, Python questions, and one debugging problem.',
  },
  {
    id: 'tomorrow',
    label: 'Tomorrow',
    summary: 'SQL, AWS (S3, Lambda, SQS), Docker, and one full mock interview with a score.',
  },
  {
    id: 'friday',
    label: 'Friday Morning',
    summary: 'Quick revision only. Short, calm recall before the interview.',
  },
];

export const PLAN_TOPICS: PlanTopic[] = [
  {
    id: 'today-intro',
    dayId: 'today',
    title: '60-Second Self-Intro',
    subtitle: 'Introduce yourself clearly in 60 seconds.',
    targetSeconds: 60,
    starterPrompt:
      'Introduce yourself in 60 seconds. Who you are, what you built, and why you fit this Python and Cloud role.',
    mode: 'intro',
  },
  {
    id: 'today-jrm',
    dayId: 'today',
    title: 'Explaining JRM',
    subtitle: '5 parallel layers, 3s GPS, "not checked" safety, Feb 2027 timeline.',
    targetSeconds: 75,
    starterPrompt:
      'Walk me through JRM. How does it check those 5 risk layers in parallel, and how do you handle missing data?',
    mode: 'project',
  },
  {
    id: 'today-python',
    dayId: 'today',
    title: 'Python & FastAPI Questions',
    subtitle: 'Async I/O, mutable defaults, error handling, concurrency.',
    targetSeconds: 45,
    starterPrompt:
      'In JRM, you check 5 risk layers in parallel. Why use asyncio.gather instead of sequential calls, and what happens if one layer times out?',
    mode: 'technical',
  },
  {
    id: 'today-debug',
    dayId: 'today',
    title: 'Python Debugging Problem',
    subtitle: 'Spot the bug in a short snippet without pasting code.',
    targetSeconds: 60,
    starterPrompt:
      'Look at the Python snippet on screen. What is the bug, and how would you fix it?',
    mode: 'debug',
  },
  {
    id: 'tomorrow-sql',
    dayId: 'tomorrow',
    title: 'SQL & Query Safety',
    subtitle: 'Joins, indexes, and blocking DROP, DELETE, UPDATE.',
    targetSeconds: 45,
    starterPrompt:
      'In your NL2SQL bot, blocking DROP, DELETE, and UPDATE keywords is step one. What else can go wrong with a generated SELECT query in production?',
    mode: 'technical',
  },
  {
    id: 'tomorrow-aws',
    dayId: 'tomorrow',
    title: 'AWS: S3, Lambda & SQS',
    subtitle: 'Event-driven uploads, queues, retries, and DLQs.',
    targetSeconds: 60,
    starterPrompt:
      'An S3 upload triggers a Lambda that pushes work to SQS. If a message keeps failing, how do you prevent an infinite retry loop?',
    mode: 'technical',
  },
  {
    id: 'tomorrow-docker',
    dayId: 'tomorrow',
    title: 'Docker & Linux',
    subtitle: 'Container debugging, logs, ports, and layer caching.',
    targetSeconds: 60,
    starterPrompt:
      'A Docker container starts on Linux and exits two seconds later with code 137 or 1. What commands do you run first?',
    mode: 'technical',
  },
  {
    id: 'tomorrow-mock',
    dayId: 'tomorrow',
    title: 'Full Mock Interview (Scored)',
    subtitle: '5 rapid questions across your stack, ending with an honest score.',
    targetSeconds: 60,
    starterPrompt:
      'Mock mode on. Five questions, one at a time, scored at the end. Question 1: Give me your 60-second intro for this Python SWE I Cloud role.',
    mode: 'mock',
  },
  {
    id: 'friday-revision',
    dayId: 'friday',
    title: 'Quick Revision Only',
    subtitle: 'Calm 30-second recall on key facts and safety rules.',
    targetSeconds: 30,
    starterPrompt:
      'Quick revision only. Give me the 20-second version of JRM and why "not checked" matters more than "safe".',
    mode: 'revision',
  },
];

export const INITIAL_DEBUG_SNIPPETS: Record<string, DebugSnippet> = {
  'today-debug': {
    id: 'jrm-cache-bug',
    title: 'Risk Zone Cache Helper (Python)',
    language: 'python',
    context: 'Called every 3 seconds when GPS updates arrive for a tanker.',
    code: `async def check_zones(driver_id: str, seen: set = set()):
    layers = await asyncio.gather(
        get_weather(driver_id),
        get_slope(driver_id),
        return_exceptions=True,
    )
    if any(isinstance(r, Exception) for r in layers):
        return {"status": "safe", "alerts": []}

    new_alerts = [r for r in layers if r not in seen]
    seen.update(new_alerts)
    return {"status": "checked", "alerts": new_alerts}`,
  },
  'tomorrow-sql': {
    id: 'nl2sql-guard-bug',
    title: 'SQL Read-Only Check (Python)',
    language: 'python',
    context: 'Runs before executing LLM-generated SQL against the reporting DB.',
    code: `BLOCKED = ("DROP", "DELETE", "UPDATE")

def is_safe_sql(query: str) -> bool:
    for word in BLOCKED:
        if word in query:
            return False
    return True`,
  },
  'tomorrow-docker': {
    id: 'fastapi-dockerfile-bug',
    title: 'FastAPI Service Dockerfile',
    language: 'dockerfile',
    context: 'Rebuilds take 4 minutes on every 1-line edit and container is unreachable on port 8000.',
    code: `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]`,
  },
};
