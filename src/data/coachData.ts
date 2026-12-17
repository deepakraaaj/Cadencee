import { DebugSnippet, TrackId, PlanTopic, ProjectFact, RoleProfile } from '../types/coach';

export const DEFAULT_ROLES: RoleProfile[] = [
  {
    id: 'python-swe1-cloud',
    title: 'Python Developer · Software Engineer I · Cloud',
    shortLabel: 'Python / SWE I / Cloud',
    experience: '2.5 years',
    focusAreas: ['Python', 'REST APIs', 'SQL', 'AWS (EC2, S3, Lambda, SNS, SQS)', 'Docker', 'CI/CD', 'Linux', 'Debugging'],
    description:
      'Python backend services, APIs, SQL, AWS, Docker, CI/CD, Linux, code reviews, and production troubleshooting.',
  },
  {
    id: 'backend-fastapi',
    title: 'Backend Engineer · FastAPI & Data Systems',
    shortLabel: 'FastAPI Backend',
    experience: '2.5 years',
    focusAreas: ['Python', 'FastAPI', 'Async I/O', 'PostgreSQL', 'LangGraph', 'Debugging'],
    description:
      'Concurrent API design, schema safety, error handling, and production debugging.',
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
    description: 'Set your own role title and skills.',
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

export const PLAN_TRACKS: { id: TrackId; label: string; summary: string }[] = [
  {
    id: 'projects',
    label: 'My Projects',
    summary: 'Explain what you built, your part, and why it was built that way.',
  },
  {
    id: 'optimize',
    label: 'Optimize Code',
    summary: 'Find the bottleneck, fix it, state the complexity and the trade-off.',
  },
  {
    id: 'justify',
    label: 'Justify Choices',
    summary: 'Defend why you chose an approach, and answer "why not X?" calmly.',
  },
  {
    id: 'cloud',
    label: 'Python + AWS',
    summary: 'boto3, S3, Lambda, SQS, SNS, IAM, Docker and CI/CD from a Python developer view.',
  },
  {
    id: 'rounds',
    label: 'Full Rounds',
    summary: 'Mixed questions across all tracks with a score, plus a fast recall drill.',
  },
];

// Where every session starts: no topic yet, he chooses what to work on.
export const OPEN_TOPIC: PlanTopic = {
  id: 'open-session',
  trackId: 'projects',
  title: 'Open Session',
  subtitle: 'Pick a topic below, say what you want on the call, or ask any doubt.',
  targetSeconds: 60,
  starterPrompt:
    'What do you want to work on today? Your projects, optimizing code, why you chose things, Python with AWS, or any doubt you have.',
  mode: 'technical',
  briefing:
    'Open session: no topic is chosen yet. Do not start a topic or ask a practice question on your own. Let him choose. When he names an area, call switch_topic with the closest topic. If he asks a doubt or wants to just talk something through, do that.',
};

// How every "why" answer should be built. Shared by several briefings.
const WHY_FRAME =
  'A strong "why" answer has 4 parts: the requirement or constraint, the option chosen, the main alternative and why it lost, and the trade-off accepted. Push for all 4. When the candidate only says what they did, ask "and why that over X?".';

export const PLAN_TOPICS: PlanTopic[] = [
  // ---------------- My Projects ----------------
  {
    id: 'projects-intro',
    trackId: 'projects',
    title: 'Self-Intro',
    subtitle: 'Who you are, what you built, why you fit a Python and Cloud role.',
    targetSeconds: 60,
    starterPrompt:
      'Tell me about yourself: who you are, what you have built, and why this Python and Cloud role fits you.',
    mode: 'intro',
    briefing: `Strong shape: 1) Python backend developer, 2.5 years at KritiLabs, Chennai. 2) Two or three builds with one line each: JRM (FastAPI route-risk service for tanker drivers), NL2SQL assistant (FastAPI + LangGraph, read-only SQL guardrails), ERPNext rollout (led a small team), RFID system delivered on-site in one week. 3) A thread that ties them together: services that must not fail silently, from requirement to delivery. 4) One line on fit: Python, APIs, SQL, cloud, and road-safety data.
Push back if it is a list of technologies, rambles, or has no "why I fit". Help him find his own thread rather than giving him lines.`,
  },
  {
    id: 'projects-jrm',
    trackId: 'projects',
    title: 'JRM Deep Dive',
    subtitle: 'Architecture, your part, and the decisions behind it.',
    targetSeconds: 90,
    starterPrompt:
      'Walk me through JRM end to end: what comes in, what goes out, and what was your part?',
    mode: 'project',
    briefing: `Verified from his code: FastAPI service. /trip-plan takes the planned route (encoded polyline), runs 5 risk layers in parallel with asyncio.gather, each with its own timeout: road and ETA, weather and disasters, schools and hospitals, curves and level crossings, live traffic. A failed source is reported as "not checked", never "safe". Every layer has the same contract (check(route) returns zones) and does not import another layer, so adding a source touches one layer. Route id is a hash of the polyline and results are cached; weather is re-checked when older than 15 minutes. /trip-live receives GPS about every 3 seconds, projects the position onto the route with a grid index, and announces each zone once, about 300 m before it. Alerted zone ids are stored per trip in Redis so a restart does not repeat alerts. Speed uses the GPS timestamp, not arrival time. Severity thresholds live in a rules file, not code. About 200 tests that need no network. A colleague wrote the original logic as one big function; he split it into 5 layers and built the APIs, live trip logic, weather, disasters, traffic, Redis state, health checks and tests. Not live yet, planned for February 2027.
Probe: why parallel, why a timeout per layer, why "not checked", why Redis and not memory, how you would scale /trip-live to many vehicles, what you would do differently. ${WHY_FRAME}`,
  },
  {
    id: 'projects-nl2sql',
    trackId: 'projects',
    title: 'NL2SQL Assistant',
    subtitle: 'How a question becomes safe SQL, and why LangGraph.',
    targetSeconds: 75,
    starterPrompt:
      'Your NL2SQL assistant turns plain questions into SQL. Walk me through what happens from the question to the answer.',
    mode: 'project',
    briefing: `Verified: FastAPI service with a LangGraph workflow: schema lookup, SQL generation, validation, an error-correction loop that retries with the database error, and SQLGlot guardrails that parse the SQL and block DROP, DELETE, UPDATE. Redis for sessions and cache. Works over MySQL and PostgreSQL. One deployment serves several products, each with its own database, guardrails and JWT auth.
Probe: why parse with SQLGlot instead of keyword matching (comments, casing, a column named "updated_at", multiple statements), why also use a read-only DB user (defence in depth), how you stop a huge SELECT (LIMIT, statement timeout), how you handle a wrong but valid query, why LangGraph over a single prompt (explicit steps, retries, state), how you would test it. ${WHY_FRAME}`,
  },
  {
    id: 'projects-delivery',
    trackId: 'projects',
    title: 'ERPNext and RFID Delivery',
    subtitle: 'Ownership, requirements, and shipping under pressure.',
    targetSeconds: 75,
    starterPrompt:
      'Tell me about the ERPNext rollout. What did you own, and what was the hardest part?',
    mode: 'project',
    briefing: `Verified: led a small team implementing ERPNext from scratch for a 700-employee manufacturer with 4 units. Functional setup (BOMs, work orders, inventory, roles) and the technical build: custom Frappe doctypes, reports, scripts, and REST and webhook integrations for mobile barcode scanners. Gathered requirements from shop-floor and office users and fixed issues after go-live without breaking live operations. Separately: an RFID weapon-tracking system for the Indian Army, built and deployed on-site in under a week: React dashboard and an offline-first Android app for handheld scanners. He cannot use the formal title "Team Lead"; he says "I led a small team".
Probe: how he turned vague business needs into specs, how he changed a live system safely, a decision he would change, how he made the offline app not lose data, what he cut to ship in a week.`,
  },
  {
    id: 'projects-eventlog',
    trackId: 'projects',
    title: 'Assessment Q1: Driving Event Log',
    subtitle: 'Explain your Python fix and defend every choice.',
    targetSeconds: 30,
    starterPrompt:
      'Your Driving Event Log solution is on screen. Walk me through it: what was wrong, and how did you fix it?',
    mode: 'project',
    briefing: `Act as a senior engineer reviewing his take-home solution. After each answer, ask ONE follow-up. After 4-5, change one rule and ask how the code changes.
Task: in-memory EventLog per vehicle. RECORD (DUPLICATE_EVENT if same vehicle, timestamp, type is in the log), COUNT start <= t < end (INVALID_RANGE if start > end, 0 for unknown vehicle), LATEST (last recorded wins on a tie, else NONE), PURGE before (remove all events with t < before; purged events no longer count as duplicates). Up to 200,000 commands. RECORD timestamps never decrease.
Original bugs: duplicate check ignored event_type; COUNT used <= end with no range error; LATEST returned the first event; PURGE was not written; every command scanned all events.
His fix: dict per vehicle; set of (vehicle, timestamp, type) for O(1) duplicate checks; timestamps never decrease so appending keeps lists sorted (key insight); COUNT = bisect_left(end) - bisect_left(start); global deque so PURGE only touches removed events; head index instead of pop(0), trimming when half the list is dead. RECORD amortised O(1), COUNT O(log n), LATEST O(1), PURGE amortised O(1) per removed event, memory O(n).
A good short summary: "Every command scanned one big list. Timestamps arrive in order, so I kept a sorted list per vehicle and used binary search for counts. A set handles duplicates, and a global queue lets purge remove only old events."
Follow-ups and model answers:
- Out-of-order events? Appending breaks the sort; use bisect.insort (O(n) insert) or SortedList; the purge queue becomes a heap.
- Why not filter the whole list on purge? O(n) per purge, too slow with many purges.
- Thread-safe? No. Lock per operation, or one writer per vehicle partition plus coordinated purging.
- Production? Memory is lost on restart; persist to a time-series store or partitioned table and purge by dropping old partitions.
- Why bisect_left for both ends? bisect_left(start) includes t = start, bisect_left(end) excludes t = end.
- Why a head index instead of pop(0)? pop(0) shifts every element, O(n); the pointer is O(1) and trimming at half keeps memory bounded.
- How would you test it? Same-second different types, start = end, start > end for an unknown vehicle, LATEST tie, purge then re-record the same event, large input for speed.
- Link to real work: JRM uses the GPS timestamp, not arrival time, and dedupes alerts with zone ids in Redis.`,
  },
  {
    id: 'projects-leaderboard',
    trackId: 'projects',
    title: 'Assessment Q2: Harsh Driving Leaderboard',
    subtitle: 'Explain your PostgreSQL query and its trade-offs.',
    targetSeconds: 20,
    starterPrompt:
      'Your leaderboard query is on screen. Talk me through how it gets the harsh events per vehicle for November.',
    mode: 'project',
    briefing: `Act as a senior engineer reviewing his SQL. After each answer, ask ONE follow-up. After 4-5, change the requirement.
Tables: fleets(fleet_id PK, name unique), vehicles(vehicle_id PK, fleet_id, plate unique), driving_events(event_id PK, vehicle_id, event_type in HARSH_BRAKE / HARSH_TURN / SPEEDING / PHONE_USE, occurred_at TIMESTAMP).
Task: for fleet 'Chennai Cabs', count HARSH_BRAKE + HARSH_TURN events per vehicle in November 2026 (half-open range), only vehicles with at least 2, return plate and harsh_events, sort by harsh_events DESC then plate ASC.
Why each part: JOINs because the fleet name is in fleets and events link to vehicles; WHERE filters rows before grouping; >= 1 Nov and < 1 Dec includes all of 30 Nov, BETWEEN would include 1 Dec 00:00:00, and comparing the raw column keeps an index usable; GROUP BY one row per vehicle; HAVING filters after counting; ORDER BY with plate as tie-breaker.
A good short summary: "I joined the three tables, filtered by fleet, event type and a half-open November range, grouped per vehicle, kept counts of 2 or more with HAVING, and sorted by count then plate."
Follow-ups and model answers:
- Which index helps? driving_events(vehicle_id, occurred_at), optionally partial on the two harsh types, and vehicles(fleet_id).
- Vehicles with zero events must show? LEFT JOIN, move event filters into the ON clause, COUNT(e.event_id), remove HAVING.
- COUNT(*) vs COUNT(e.event_id)? Same with inner joins; only COUNT(e.event_id) is correct with a LEFT JOIN.
- Why not EXTRACT(MONTH FROM occurred_at) = 11? A function on the column stops a plain index being used, and it ignores the year.
- Top 3 per fleet for every fleet? ROW_NUMBER() or RANK() OVER (PARTITION BY fleet_id ORDER BY count DESC) in a CTE, then filter rank <= 3.`,
  },

  // ---------------- Optimize Code ----------------
  {
    id: 'optimize-lookup',
    trackId: 'optimize',
    title: 'Slow Lookup in a Loop',
    subtitle: 'Data structure choice and Big-O.',
    targetSeconds: 45,
    starterPrompt:
      'This function is slow with 500,000 trips and 20,000 flagged ids. Why, and how would you make it fast?',
    mode: 'optimize',
    briefing: `Issue: "in" on a list is O(m), so the loop is O(n*m), about 10 billion checks. Fix: convert flagged_ids to a set once, O(n + m). Can also use a list comprehension. Follow-ups: what does a set cost in memory; why are set lookups O(1) on average (hashing); what if the data is too big for memory (stream trips, or push the filter into SQL with a JOIN or an indexed IN); how would you prove it is faster (timeit, cProfile, test with real sizes).`,
  },
  {
    id: 'optimize-n-plus-one',
    trackId: 'optimize',
    title: 'N+1 Database Queries',
    subtitle: 'Move work into one query, and index it.',
    targetSeconds: 60,
    starterPrompt:
      'This fleet report is slow for a fleet with 2,000 vehicles. What is the problem, and how would you fix it?',
    mode: 'optimize',
    briefing: `Issue: one query for vehicles, then one query per vehicle (N+1), so 2,001 round trips. Fix: a single query: vehicles LEFT JOIN driving_events, GROUP BY vehicle, COUNT(e.event_id) so vehicles with zero events still appear; index driving_events(vehicle_id). Follow-ups: why LEFT JOIN and COUNT(e.event_id); how to spot N+1 in production (query logs, APM, counting queries in tests); how an ORM causes it and the fix (select_related, prefetch, joinedload); what if the report is still slow (EXPLAIN ANALYZE, composite index with time column, pre-aggregated daily table, cache).`,
  },
  {
    id: 'optimize-async',
    trackId: 'optimize',
    title: 'Sequential Awaits',
    subtitle: 'Concurrency for I/O-bound calls.',
    targetSeconds: 45,
    starterPrompt:
      'This route check takes almost 3 seconds. How would you bring it down, and what can go wrong with your fix?',
    mode: 'optimize',
    briefing: `Issue: four independent I/O calls are awaited one after another, so total time is the sum (about 2.7 s). Fix: asyncio.gather so total is close to the slowest call (about 0.9 s); wrap each in asyncio.wait_for with its own timeout; use return_exceptions=True or handle errors per call so one failure becomes "not checked" instead of failing everything; share one httpx.AsyncClient for connection pooling. This is exactly what JRM does. Follow-ups: why asyncio and not threads here (I/O-bound, many calls, cheap tasks); when would threads or processes be right (blocking libraries; CPU-bound work and the GIL); what if a third-party API rate-limits you (semaphore, backoff, cache).`,
  },
  {
    id: 'optimize-memory',
    trackId: 'optimize',
    title: 'Huge File in Memory',
    subtitle: 'Streaming with generators.',
    targetSeconds: 45,
    starterPrompt:
      'This runs out of memory on an 8 GB file of JSON lines. How would you fix it?',
    mode: 'optimize',
    briefing: `Issue: readlines() loads the whole file, then two more full lists are built, so memory is several times the file size. Fix: iterate the file object line by line and sum a generator: sum(1 for line in f if json.loads(line)["type"] in HARSH); make HARSH a set constant. Memory becomes O(1), time stays O(n). Follow-ups: what is a generator and why it saves memory; how to make it faster (orjson, skip parsing lines that cannot match, multiprocessing over file chunks since JSON parsing is CPU-bound); what if the file is in S3 (stream the object body, or use S3 Select or Athena so you do not download it).`,
  },
  {
    id: 'optimize-cache',
    trackId: 'optimize',
    title: 'Repeated Expensive Work',
    subtitle: 'Caching, keys, TTL, and invalidation.',
    targetSeconds: 60,
    starterPrompt:
      'This runs on every app refresh, often for the same route, and calls paid APIs each time. How would you optimize it?',
    mode: 'optimize',
    briefing: `Issue: identical requests redo 3 seconds of work and paid API calls. Fix: cache the result keyed by a hash of the polyline (JRM uses a hash of the polyline as the route id) in Redis with a TTL; split slow-changing layers (roads, schools, curves) from fast-changing ones (weather, traffic) and give them different TTLs; protect against many requests computing the same miss at once (a lock or single-flight). Follow-ups: why Redis and not an in-process dict (shared across workers, survives restarts of one worker, TTL built in); what to do when Redis is down (fall back to computing, never crash); how to pick a TTL; cache invalidation when rules change (version the key).`,
  },
  {
    id: 'optimize-any',
    trackId: 'optimize',
    title: 'Optimize Any Code (Generated)',
    subtitle: 'Fresh slow code every time. Use "New Problem".',
    targetSeconds: 60,
    starterPrompt:
      'Here is some working but slow code. Talk me through how you would find the bottleneck before you change anything.',
    mode: 'optimize',
    briefing: `Coach the method, not only the answer: 1) measure first (timeit, cProfile, logs, EXPLAIN), 2) find the hot spot, 3) pick the fix (better data structure, fewer round trips, batching, concurrency, caching, streaming, indexing), 4) state the new complexity, 5) name the trade-off (memory, staleness, complexity), 6) verify with a test and a benchmark. Praise when he asks about input size and constraints first.`,
  },

  // ---------------- Justify Choices ----------------
  {
    id: 'justify-framework',
    trackId: 'justify',
    title: 'Why FastAPI?',
    subtitle: 'Framework choice vs Django and Flask.',
    targetSeconds: 45,
    starterPrompt:
      'You used FastAPI for JRM and the NL2SQL assistant. Why FastAPI and not Django or Flask?',
    mode: 'technical',
    briefing: `Good reasons: native async, which fits many outbound API calls (JRM's 5 layers); Pydantic validation and typed request and response models; automatic OpenAPI docs for the team consuming the API; light, API-only services. Honest trade-off: Django brings an ORM, admin and auth out of the box, better for a CRUD-heavy app with an admin; Flask is simpler but sync-first. Push: "Would you pick FastAPI for an admin-heavy internal tool?" ${WHY_FRAME}`,
  },
  {
    id: 'justify-concurrency',
    trackId: 'justify',
    title: 'asyncio vs Threads vs Processes',
    subtitle: 'The GIL and choosing a concurrency model.',
    targetSeconds: 45,
    starterPrompt:
      'In JRM you used asyncio.gather. Why asyncio and not threads or multiprocessing?',
    mode: 'technical',
    briefing: `Good answer: the work is I/O-bound (HTTP calls), so asyncio runs many waits on one thread cheaply; threads would also work for I/O but cost more per task and need care with shared state; the GIL means threads do not speed up CPU-bound Python, so CPU-heavy work (parsing, geometry on huge routes) goes to processes or a worker pool. Pitfall: one blocking call (requests, time.sleep, heavy CPU) inside async code freezes the event loop; use run_in_executor or an async library. ${WHY_FRAME}`,
  },
  {
    id: 'justify-storage',
    trackId: 'justify',
    title: 'Why Redis? Why PostgreSQL?',
    subtitle: 'Choosing where data lives.',
    targetSeconds: 60,
    starterPrompt:
      'JRM keeps alerted zones in Redis. Why Redis, and not PostgreSQL or just a Python dict?',
    mode: 'technical',
    briefing: `Good answer: per-trip alert state is small, hot, written every few seconds, and short-lived, so Redis fits (fast, TTL to expire finished trips, shared across workers, survives an app restart); a dict is lost on restart and not shared across workers, which is why JRM moved it out of memory; PostgreSQL is right for durable, relational, queried data (trip history, reports). Trade-offs: Redis persistence is weaker, so do not keep the only copy of important data there. Push: "What if Redis goes down mid-trip?" (fail safe: may repeat an alert rather than miss one, log and alert). ${WHY_FRAME}`,
  },
  {
    id: 'justify-guardrails',
    trackId: 'justify',
    title: 'Why Parse SQL Instead of Blocking Keywords?',
    subtitle: 'Defence in depth for AI-generated SQL.',
    targetSeconds: 45,
    starterPrompt:
      'Your NL2SQL guardrail uses SQLGlot. Why not just check if the query contains DROP or DELETE?',
    mode: 'technical',
    briefing: `Good answer: keyword matching has false positives (a column named updated_at, a string value 'DELETE') and false negatives (comments, odd casing, stacked statements, functions with side effects); parsing gives the real statement type, so only a single SELECT is allowed. Defence in depth: also run as a read-only database user, add LIMIT and a statement timeout, and restrict schemas per tenant. Push: "If you had to keep only one protection, which?" (the read-only DB user, because it holds even if the parser is wrong). ${WHY_FRAME}`,
  },
  {
    id: 'justify-design',
    trackId: 'justify',
    title: 'Design Choices Under Pushback',
    subtitle: 'Monolith vs services, sync vs queue, build vs buy.',
    targetSeconds: 60,
    starterPrompt:
      'You split JRM into 5 independent layers. Some would say that is over-engineering. Defend it.',
    mode: 'technical',
    briefing: `Good answer: the original was one big function, so one failing source broke everything and every change touched everything; one contract per layer lets each fail alone ("not checked"), be tested alone, and be added without touching the APIs; it is still one service, not 5 microservices, so no network or deployment overhead. Concede what is fair: more files and an abstraction to learn. Then move to other pushbacks one at a time: "Why not a queue between the layers?", "Why not buy a routing risk API?", "When would you split it into microservices?" Coach him to agree with the valid part first, then justify calmly. ${WHY_FRAME}`,
  },

  // ---------------- Python + AWS ----------------
  {
    id: 'cloud-s3-upload',
    trackId: 'cloud',
    title: 'boto3 and S3 Uploads',
    subtitle: 'Clients, streaming uploads, concurrency, keys.',
    targetSeconds: 60,
    starterPrompt:
      'This uploads thousands of trip files to S3 and is slow. What would you change?',
    mode: 'optimize',
    briefing: `Issues: creates a new boto3 client per file (expensive); reads each whole file into memory; uploads one at a time; uses the local path as the S3 key. Fixes: create the client once and reuse it; use upload_file, which streams and does multipart uploads for large files; run uploads concurrently with a ThreadPoolExecutor (boto3 clients are thread-safe, resources are not); use clear keys like trips/2026/12/17/<trip_id>.json for partitioning; configure retries. Follow-ups: presigned URLs so a phone uploads directly to S3 without passing through your API; S3 event notifications to trigger processing; storage classes and lifecycle rules for old data.`,
  },
  {
    id: 'cloud-lambda',
    trackId: 'cloud',
    title: 'Lambda Processing SQS Messages',
    subtitle: 'Cold starts, reuse, partial failures, idempotency.',
    targetSeconds: 60,
    starterPrompt:
      'This Lambda is triggered by SQS. What problems do you see, and how would you fix them?',
    mode: 'optimize',
    briefing: `Issues: boto3 client and DB connection are created on every invocation (move them outside the handler so warm invocations reuse them); one bad message fails the whole batch and all messages retry (return batchItemFailures with partial batch responses); SQS is at-least-once, so the same message can arrive twice (make save_events idempotent with a unique key or upsert); many concurrent Lambdas can exhaust Postgres connections (RDS Proxy or limit concurrency); Lambda timeout must be less than the queue visibility timeout. Add a dead-letter queue for messages that keep failing. Follow-ups: cold starts and how to reduce them; Lambda vs a container on ECS or EC2 for steady high traffic; how you would log and trace it (CloudWatch, structured logs with a trip id).`,
  },
  {
    id: 'cloud-sqs-worker',
    trackId: 'cloud',
    title: 'SQS Worker in Python',
    subtitle: 'Delete after success, long polling, batching, DLQ.',
    targetSeconds: 60,
    starterPrompt:
      'This SQS worker sometimes loses messages and the AWS bill is high. Why?',
    mode: 'debug',
    briefing: `Issues: deletes the message before processing, so a crash loses it (process first, delete after success); short polling with no WaitTimeSeconds makes many empty, billed requests (WaitTimeSeconds=20 for long polling); receives one message at a time (MaxNumberOfMessages=10 and delete_message_batch); no protection against duplicates (idempotent processing); no dead-letter queue for poison messages; visibility timeout must exceed processing time. Follow-ups: SQS vs SNS (queue to one consumer group vs pub/sub fan-out, often SNS to several SQS queues); standard vs FIFO queues (ordering and exactly-once processing within a group, lower throughput); how to scale workers on queue depth.`,
  },
  {
    id: 'cloud-architecture',
    trackId: 'cloud',
    title: 'Design: Driving Events on AWS',
    subtitle: 'From phone to processed data, with the reasons.',
    targetSeconds: 90,
    starterPrompt:
      'Phones send driving events in batches. Design a simple AWS pipeline that stores them and computes a daily risk summary per driver. Start with the flow.',
    mode: 'technical',
    briefing: `Reasonable design for 2.5 years: API (API Gateway or a FastAPI service on ECS) validates and authenticates, writes the raw batch to S3 and puts a message on SQS (or S3 event to SQS); workers (Lambda or containers) parse, dedupe by event id, and write to PostgreSQL or a time-series table partitioned by date; a scheduled job (EventBridge plus Lambda) computes daily summaries; SNS for alerts. Must mention: late and out-of-order events (use event time, not arrival time, just like JRM), idempotency, DLQ, monitoring with CloudWatch, IAM roles with least privilege. Push on each choice with "why", and on scale: "10x more phones?" Accept simple answers that are justified.`,
  },
  {
    id: 'cloud-security',
    trackId: 'cloud',
    title: 'IAM, Secrets, and Config',
    subtitle: 'No keys in code, least privilege, environments.',
    targetSeconds: 45,
    starterPrompt:
      'How does your Python code on AWS get permission to read S3 without putting access keys in the code?',
    mode: 'technical',
    briefing: `Good answer: never hardcode keys; boto3 picks up credentials from an IAM role attached to the EC2 instance, ECS task or Lambda; give the role least privilege (only the bucket and actions needed); store secrets like DB passwords in Secrets Manager or SSM Parameter Store, and config in environment variables per environment. Follow-ups: what to do if a key is leaked (rotate and revoke immediately, check CloudTrail); difference between a user and a role; how local development gets credentials (aws configure profile, never commit .env).`,
  },
  {
    id: 'cloud-docker-cicd',
    trackId: 'cloud',
    title: 'Docker and CI/CD for a Python Service',
    subtitle: 'Fast builds, reachable containers, safe deploys.',
    targetSeconds: 60,
    starterPrompt:
      'This Dockerfile rebuilds slowly on every 1-line change and the API is unreachable on port 8000. Fix it, then tell me how you would deploy it.',
    mode: 'debug',
    briefing: `Dockerfile issues: COPY . . before pip install breaks layer caching (copy requirements.txt, install, then copy code); uvicorn bound to 127.0.0.1 is unreachable from outside the container (use 0.0.0.0); add --no-cache-dir, a .dockerignore, a non-root user. CI/CD: on push run lint and pytest, build the image, tag it with the git commit, push to ECR, deploy to ECS or EC2, run a health check, roll back to the previous tag if it fails. Follow-ups: how to debug a container that exits immediately (docker logs, docker inspect exit code, run with a shell); how to pass secrets (not baked into the image); multi-stage builds to shrink the image.`,
  },
  {
    id: 'cloud-linux-prod',
    trackId: 'cloud',
    title: 'Production Issue on Linux',
    subtitle: 'Triage, logs, root cause, prevention.',
    targetSeconds: 60,
    starterPrompt:
      'After a deploy, your Python API on an EC2 box returns 500s for some users and CPU is at 100%. What do you do in the first 15 minutes?',
    mode: 'technical',
    briefing: `Good order: 1) limit impact first: roll back if the deploy is the likely cause, 2) tell the team, 3) look: logs (journalctl, docker logs, CloudWatch), top or htop for the process, free -h, df -h, ss -tulpn for ports, 4) find the cause (a new code path, an infinite loop, a slow query, a missing index, a blocking call in async code), 5) fix forward with a test, 6) write a short post-incident note and add monitoring or an alert. Praise "rollback first, debug second". Follow-ups: how to find which request is slow (request ids, structured logs, APM), and how to stop it happening again.`,
  },

  // ---------------- Full Rounds ----------------
  {
    id: 'rounds-mock',
    trackId: 'rounds',
    title: 'Full Practice Round (Scored)',
    subtitle: '5 questions across all tracks, then an honest score.',
    targetSeconds: 60,
    starterPrompt:
      'Practice round. Five questions, one at a time, with a score at the end. First one: tell me about yourself and the work you are proudest of.',
    mode: 'mock',
    briefing: `Use these 5 in order, each with one follow-up: 1) self-intro, 2) a JRM or NL2SQL "why did you build it that way" question, 3) an optimization question with Big-O, 4) a Python plus AWS question (S3, Lambda, SQS or IAM), 5) the assessment: Event Log or SQL leaderboard follow-up. Score how he reasons, justifies, and recovers, not only correctness.`,
  },
  {
    id: 'rounds-recall',
    trackId: 'rounds',
    title: 'Fast Recall',
    subtitle: 'Short, calm questions to warm up.',
    targetSeconds: 30,
    starterPrompt:
      'Quick one to warm up: what is JRM, and why does "not checked" matter more than "safe"?',
    mode: 'revision',
    briefing: `Short questions, one at a time, each answerable in a few sentences: JRM in one line; NL2SQL in one line; why asyncio.gather; why a set over a list; N+1 and the fix; SQS at-least-once and idempotency; IAM role vs access keys; COPY order in a Dockerfile; half-open time ranges; Event Log key insight. Keep the tone light and build momentum.`,
  },
];

export const INITIAL_DEBUG_SNIPPETS: Record<string, DebugSnippet> = {
  'projects-eventlog': {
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
  'projects-leaderboard': {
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
  'optimize-lookup': {
    id: 'optimize-lookup-snippet',
    title: 'Filter Flagged Trips (Python)',
    language: 'python',
    context: '500,000 trips, 20,000 flagged ids. Works, but takes minutes.',
    code: `def find_flagged_trips(trips: list[dict], flagged_ids: list[str]) -> list[dict]:
    result = []
    for trip in trips:
        if trip["vehicle_id"] in flagged_ids:
            result.append(trip)
    return result`,
  },
  'optimize-n-plus-one': {
    id: 'optimize-n-plus-one-snippet',
    title: 'Fleet Report (Python + SQL)',
    language: 'python',
    context: 'Fleet with 2,000 vehicles. Report takes 40 seconds.',
    code: `def fleet_report(conn, fleet_id: int) -> list[dict]:
    cur = conn.cursor()
    cur.execute(
        "SELECT vehicle_id, plate FROM vehicles WHERE fleet_id = %s",
        (fleet_id,),
    )
    report = []
    for vehicle_id, plate in cur.fetchall():
        cur.execute(
            "SELECT COUNT(*) FROM driving_events WHERE vehicle_id = %s",
            (vehicle_id,),
        )
        report.append({"plate": plate, "events": cur.fetchone()[0]})
    return report`,
  },
  'optimize-async': {
    id: 'optimize-async-snippet',
    title: 'Route Check (async Python)',
    language: 'python',
    context: 'Four independent API calls. Total response time is about 2.7 seconds.',
    code: `async def check_route(route) -> list:
    weather = await fetch_weather(route)   # ~800 ms
    traffic = await fetch_traffic(route)   # ~600 ms
    places = await fetch_places(route)     # ~900 ms
    curves = await fetch_curves(route)     # ~400 ms
    return [weather, traffic, places, curves]`,
  },
  'optimize-memory': {
    id: 'optimize-memory-snippet',
    title: 'Count Harsh Events in a Log File (Python)',
    language: 'python',
    context: 'The file is 8 GB of JSON lines. The process is killed for running out of memory.',
    code: `import json

def count_harsh_events(path: str) -> int:
    with open(path) as f:
        lines = f.readlines()
    events = [json.loads(line) for line in lines]
    harsh = [e for e in events if e["type"] in ("HARSH_BRAKE", "HARSH_TURN")]
    return len(harsh)`,
  },
  'optimize-cache': {
    id: 'optimize-cache-snippet',
    title: 'Route Risk Endpoint (Python)',
    language: 'python',
    context: 'Called on every app refresh, often with the same route. Each call takes about 3 seconds and hits paid APIs.',
    code: `@app.post("/route-risk")
async def route_risk(req: RouteRequest) -> dict:
    points = decode_polyline(req.polyline)    # 5,000+ points
    zones = await run_all_layers(points)      # ~3 s, paid APIs
    return {"zones": zones}`,
  },
  'cloud-s3-upload': {
    id: 'cloud-s3-upload-snippet',
    title: 'Upload Trip Files to S3 (boto3)',
    language: 'python',
    context: 'Uploading 10,000 trip files takes over an hour.',
    code: `import boto3

def upload_trip_files(paths: list[str], bucket: str) -> None:
    for path in paths:
        s3 = boto3.client("s3")
        with open(path, "rb") as f:
            data = f.read()
        s3.put_object(Bucket=bucket, Key=path, Body=data)`,
  },
  'cloud-lambda': {
    id: 'cloud-lambda-snippet',
    title: 'SQS-Triggered Lambda (Python)',
    language: 'python',
    context: 'Each SQS message points to a batch of driving events in S3.',
    code: `import json
import boto3

def handler(event, context):
    s3 = boto3.client("s3")
    db = connect_to_postgres()
    for record in event["Records"]:
        body = json.loads(record["body"])
        obj = s3.get_object(Bucket=body["bucket"], Key=body["key"])
        save_events(db, json.loads(obj["Body"].read()))
    db.close()
    return {"status": "ok"}`,
  },
  'cloud-sqs-worker': {
    id: 'cloud-sqs-worker-snippet',
    title: 'SQS Worker (boto3)',
    language: 'python',
    context: 'Some messages disappear without being processed, and the SQS bill is high.',
    code: `import boto3

sqs = boto3.client("sqs")

def poll(queue_url: str) -> None:
    while True:
        resp = sqs.receive_message(QueueUrl=queue_url)
        for msg in resp.get("Messages", []):
            sqs.delete_message(
                QueueUrl=queue_url,
                ReceiptHandle=msg["ReceiptHandle"],
            )
            process(msg["Body"])`,
  },
  'cloud-docker-cicd': {
    id: 'fastapi-dockerfile-bug',
    title: 'FastAPI Service Dockerfile',
    language: 'dockerfile',
    context: 'Rebuilds take 4 minutes on every 1-line edit and the container is unreachable on port 8000.',
    code: `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"]`,
  },
};
