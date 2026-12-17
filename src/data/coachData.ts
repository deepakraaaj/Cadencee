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
    label: 'Wed 16 Dec',
    summary: 'Self-intro, explaining JRM, Python questions, and one debugging problem.',
  },
  {
    id: 'tomorrow',
    label: 'Thu 17 Dec',
    summary: 'Your 2 assessment solutions, SQL, AWS (S3, Lambda, SQS), Docker, and one full mock interview with a score.',
  },
  {
    id: 'friday',
    label: 'Fri 18 Dec · Interview',
    summary: 'Interview 2:00 to 3:00 PM IST. Morning: quick revision only, short and calm recall.',
  },
];

// Picks the plan day that matches the visitor's local calendar date.
export function getCurrentPlanDay(now: Date = new Date()): PlanDayId {
  const day = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  if (day >= 20261218) return 'friday';
  if (day === 20261217) return 'tomorrow';
  return 'today';
}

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
    id: 'assessment-eventlog',
    dayId: 'tomorrow',
    title: 'Assessment Q1: Driving Event Log',
    subtitle: 'Explain your Python fix, then handle interviewer follow-ups.',
    targetSeconds: 30,
    starterPrompt:
      'Your solution for the Driving Event Log is on screen. Walk me through it in 30 seconds: what was wrong and how did you fix it?',
    mode: 'project',
    briefing: `Act as the CMT interviewer reviewing the candidate's take-home assessment. After each answer, probe with ONE follow-up ("Why a deque?", "What is the complexity?", "What if...?"). Press on anything vague. After 4-5 follow-ups, change one rule and ask how the code would change.

Task: in-memory EventLog per vehicle. RECORD (DUPLICATE_EVENT if same vehicle, timestamp, type is in the log), COUNT start <= t < end (INVALID_RANGE if start > end, 0 for unknown vehicle), LATEST (last recorded wins on a tie, else NONE), PURGE before (remove all events with t < before; purged events no longer count as duplicates). Up to 200,000 commands. RECORD timestamps never decrease.
Original bugs: duplicate check ignored event_type; COUNT used <= end with no range error; LATEST returned the first event; PURGE was not written; every command scanned all events.
Candidate's fix: dict per vehicle; set of (vehicle, timestamp, type) for O(1) duplicate checks; timestamps never decrease so appending keeps lists sorted (key insight); COUNT = bisect_left(end) - bisect_left(start); global deque so PURGE only touches removed events; head index instead of pop(0), trimming when half the list is dead. RECORD amortised O(1), COUNT O(log n), LATEST O(1), PURGE amortised O(1) per removed event, memory O(n).
Bugs hit while typing: self.events left in __init__; self.vehicle_id[vid] instead of self.vehicles[vid]; del times[:head] typed twice instead of del types[:head].
Good 30-second answer: "Every command scanned one big list. Timestamps arrive in order, so I kept a sorted list per vehicle and used binary search for counts. A set handles duplicates, and a global queue lets purge remove only old events."

Follow-ups and model answers:
- Out-of-order events? Appending breaks the sort; use bisect.insort (O(n) insert) or SortedList; purge queue becomes a heap.
- Why not filter the whole list on purge? O(n) per purge, too slow with many purges.
- Thread-safe? No. Lock per operation, or one writer per vehicle partition plus coordinated purging.
- Production? Memory is lost on restart; persist to a time-series store or partitioned table and purge by dropping old partitions.
- Why bisect_left for both ends? bisect_left(start) includes t = start, bisect_left(end) excludes t = end, giving start <= t < end.
- Why a head index instead of pop(0)? pop(0) shifts every element, O(n); the pointer is O(1) and trimming at half keeps memory bounded.
- How would you test it? Same-second different types, start = end, start > end for an unknown vehicle, LATEST tie, purge then re-record the same event, large input for speed.
- Link to real work: JRM uses the GPS timestamp, not arrival time, and dedupes alerts with a set of zone ids in Redis so a restart does not repeat them.`,
  },
  {
    id: 'assessment-leaderboard',
    dayId: 'tomorrow',
    title: 'Assessment Q2: Harsh Driving Leaderboard',
    subtitle: 'Explain your PostgreSQL query, then handle follow-ups.',
    targetSeconds: 20,
    starterPrompt:
      'Your leaderboard query is on screen. Explain it in 20 seconds: how does it get the harsh events per vehicle for November?',
    mode: 'project',
    briefing: `Act as the CMT interviewer reviewing the candidate's SQL assessment. After each answer, probe with ONE follow-up. Press on anything vague. After 4-5 follow-ups, change the requirement and ask how the query would change.

Tables: fleets(fleet_id PK, name unique), vehicles(vehicle_id PK, fleet_id, plate unique), driving_events(event_id PK, vehicle_id, event_type in HARSH_BRAKE / HARSH_TURN / SPEEDING / PHONE_USE, occurred_at TIMESTAMP).
Task: for fleet 'Chennai Cabs', count HARSH_BRAKE + HARSH_TURN events per vehicle in November 2026 (1 Nov 00:00 up to but not including 1 Dec 00:00), only vehicles with at least 2, return plate and harsh_events, sort by harsh_events DESC then plate ASC.
Why each part: JOINs because the fleet name is in fleets and events link to vehicles; WHERE filters rows before grouping; >= 1 Nov and < 1 Dec includes all of 30 Nov, while BETWEEN would wrongly include 1 Dec 00:00:00, and comparing the raw column keeps an index usable; GROUP BY gives one row per vehicle; HAVING filters after counting because WHERE cannot use COUNT; ORDER BY count DESC with plate as tie-breaker.
Good 20-second answer: "I joined the three tables, filtered by fleet, event type and a half-open November range, grouped per vehicle, kept counts of 2 or more with HAVING, and sorted by count then plate."

Follow-ups and model answers:
- Which index helps? driving_events(vehicle_id, occurred_at), optionally partial on the two harsh types, and vehicles(fleet_id).
- Vehicles with zero events must show? LEFT JOIN, move event filters into the ON clause, COUNT(e.event_id), remove HAVING.
- COUNT(*) vs COUNT(e.event_id)? Same with inner joins; only COUNT(e.event_id) is correct with a LEFT JOIN.
- Why not BETWEEN? It is inclusive, so it would count events at exactly 1 Dec 00:00:00.
- Why not WHERE EXTRACT(MONTH FROM occurred_at) = 11? Wrapping the column in a function stops a plain index from being used, and it ignores the year.
- Why GROUP BY vehicle_id and not just plate? Plate is unique, so the result is the same; grouping by the primary key is the safe habit because two rows could share a non-unique label.
- Top 3 per fleet for every fleet? Window function: ROW_NUMBER() or RANK() OVER (PARTITION BY fleet_id ORDER BY count DESC) in a CTE, then filter rank <= 3.`,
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
  'assessment-eventlog': {
    id: 'assessment-eventlog-solution',
    title: 'Your Assessment Solution: EventLog (Python)',
    language: 'python',
    context: 'Your fixed EventLog class. Be ready to defend every line.',
    code: `from bisect import bisect_left
from collections import deque

class EventLog:
    def __init__(self):
        self.vehicles = {}          # id -> [timestamps, types, head]
        self.seen = set()           # (id, timestamp, type)
        self.queue = deque()        # all events, oldest first

    def record(self, vehicle_id, timestamp, event_type):
        key = (vehicle_id, timestamp, event_type)
        if key in self.seen:
            raise EventLogError("DUPLICATE_EVENT")
        self.seen.add(key)
        self.queue.append(key)
        v = self.vehicles.get(vehicle_id)
        if v is None:
            v = self.vehicles[vehicle_id] = [[], [], 0]
        v[0].append(timestamp)
        v[1].append(event_type)

    def count(self, vehicle_id, start, end):
        if start > end:
            raise EventLogError("INVALID_RANGE")
        v = self.vehicles.get(vehicle_id)
        if v is None:
            return 0
        times, _, head = v
        return (bisect_left(times, end, head)
                - bisect_left(times, start, head))

    def latest(self, vehicle_id):
        v = self.vehicles.get(vehicle_id)
        if v is None:
            return None
        return (v[0][-1], v[1][-1])

    def purge(self, before):
        removed = 0
        while self.queue and self.queue[0][1] < before:
            key = self.queue.popleft()
            self.seen.discard(key)
            vid = key[0]
            v = self.vehicles[vid]
            v[2] += 1
            times, types, head = v
            if head == len(times):
                del self.vehicles[vid]
            elif head * 2 >= len(times):
                del times[:head]
                del types[:head]
                v[2] = 0
            removed += 1
        return removed`,
  },
  'assessment-leaderboard': {
    id: 'assessment-leaderboard-solution',
    title: 'Your Assessment Solution: Harsh Driving Leaderboard (PostgreSQL)',
    language: 'sql',
    context: 'Your leaderboard query for Chennai Cabs, November 2026.',
    code: `SELECT v.plate,
       COUNT(*) AS harsh_events
FROM fleets f
JOIN vehicles v ON v.fleet_id = f.fleet_id
JOIN driving_events e ON e.vehicle_id = v.vehicle_id
WHERE f.name = 'Chennai Cabs'
  AND e.event_type IN ('HARSH_BRAKE', 'HARSH_TURN')
  AND e.occurred_at >= TIMESTAMP '2026-11-01 00:00:00'
  AND e.occurred_at < TIMESTAMP '2026-12-01 00:00:00'
GROUP BY v.vehicle_id, v.plate
HAVING COUNT(*) >= 2
ORDER BY harsh_events DESC, v.plate ASC;`,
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
