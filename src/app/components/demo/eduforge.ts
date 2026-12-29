import type { Demo, Scenario, Source } from "./types";

/* All course content and scores below are invented sample data.
   Models, top-K, threshold, dimensions and window size match the EduForge AI repo. */

const LECTURE = "Intro to Databases, Lecture 4: Indexing";

const CITED: Source[] = [
    {
        n: 1,
        lecture: LECTURE,
        range: "6:12 - 6:57",
        text: "Without an index, the database has to read every row to find one email address. An index is a separate sorted structure, usually a B-tree, so the lookup walks a few levels of the tree and jumps straight to the matching row.",
    },
    {
        n: 2,
        lecture: LECTURE,
        range: "14:03 - 14:48",
        text: "Indexes are not free. Every insert, update and delete also has to update each index on that table, and the index takes disk space. So add them for the columns you actually search on, not for every column.",
    },
];

const SCENARIOS: Scenario[] = [
    {
        id: "ask",
        label: "Ask the course",
        hint: "Cited answer with timestamps",
        run: async (a) => {
            await a.user("Why does an index make a lookup faster, and what does it cost?");
            await a.tool("embed_query", '{ model: "text-embedding-3-small", dimensions: 1024 }', "Question turned into a vector", 184);
            await a.tool("vector_search", '{ store: "pinecone", topK: 5 }', "5 passages, ranked by similarity", 96, {
                ranks: [
                    { ref: "Lecture 4 at 6:12", score: 0.28, kept: true },
                    { ref: "Lecture 4 at 14:03", score: 0.24, kept: true },
                    { ref: "Lecture 4 at 6:55", score: 0.19, kept: true },
                    { ref: "Lecture 2 at 31:40", score: 0.12, kept: false },
                    { ref: "Lecture 1 at 2:05", score: 0.09, kept: false },
                ],
            });
            await a.tool("relevance_filter", "{ min_score: 0.15 }", "3 passages pass, 2 dropped", 4);
            await a.tool("chat_completion", '{ model: "gpt-4o-mini", stream: true, passages: 3 }', "Answer limited to the 3 passages. It cites 2", 910);
            await a.say("Without an index, the database reads every row. An index is a separate sorted structure, so the lookup can jump straight to the matching row. [#1]");
            await a.say("The cost: every insert, update and delete must also update the index, and it takes disk space. [#2]");
            a.sources(CITED);
            a.note("Query logged: top score 0.28, 2 citations, grounded.");
            a.finish();
        },
    },
    {
        id: "off-topic",
        label: "Off-topic question",
        hint: "Not in the course, so it says so",
        run: async (a) => {
            await a.user("How do I deploy my app on Kubernetes?");
            await a.tool("embed_query", '{ model: "text-embedding-3-small", dimensions: 1024 }', "Question turned into a vector", 171);
            await a.tool("vector_search", '{ store: "pinecone", topK: 5 }', "5 passages, ranked by similarity", 92, {
                ranks: [
                    { ref: "Lecture 6 at 3:10", score: 0.08, kept: false },
                    { ref: "Lecture 1 at 2:05", score: 0.07, kept: false },
                    { ref: "Lecture 3 at 18:22", score: 0.05, kept: false },
                    { ref: "Lecture 4 at 0:00", score: 0.04, kept: false },
                    { ref: "Lecture 2 at 9:47", score: 0.03, kept: false },
                ],
            });
            await a.tool("relevance_filter", "{ min_score: 0.15 }", "0 passages pass. Top score was 0.08", 4);
            await a.tool("chat_completion", '{ model: "gpt-4o-mini", stream: true, passages: 0 }', "Told there is no course content. No citations", 540);
            await a.say("The course content does not cover Kubernetes or deployment, so I can't answer this from your lectures. Ask me about something taught in the course.");
            a.note("Query logged as a content gap: 0 passages, not grounded. It shows up in analytics.");
            a.finish();
        },
    },
    {
        id: "upload",
        label: "Upload a lecture",
        hint: "Instructor view, background worker",
        run: async (a) => {
            const file = "intro-db-lecture-4.srt";
            await a.user("Upload Lecture 4: Indexing to Intro to Databases.", file);
            await a.tool("POST /api/upload/subtitles", `{ file: "${file}" }`, "{ queued: true }. The API answers at once", 74);
            await a.say("Your file is queued. A background worker indexes it while you keep working.");
            a.upload({ file });
            await a.tool("parse_cues", "{ worker: \"bull\", format: \"srt\" }", "312 timestamped cues stored in MongoDB", 380, {
                progress: (f) => a.upload({ cues: [Math.round(312 * f), 312] }),
            });
            await a.tool("merge_windows", "{ max_seconds: 45, max_chars: 800, overlap: \"1 cue\" }", "29 overlapping windows", 12, {
                progress: (f) => a.upload({ windows: [Math.round(29 * f), 29] }),
            });
            await a.tool("embed_windows", '{ model: "text-embedding-3-small", dimensions: 1024, batch: 100 }', "29 vectors from 1 batch", 1240, {
                progress: (f) => a.upload({ embedded: [Math.round(29 * f), 29] }),
                animMs: 2600,
            });
            await a.tool("upsert_vectors", '{ store: "pinecone", metadata: "text + timestamps" }', "29 vectors upserted", 410, {
                progress: (f) => a.upload({ upserted: [Math.round(29 * f), 29] }),
            });
            await a.pause(300);
            a.upload({ ready: true });
            a.finish();
        },
    },
];

const REPO = "https://github.com/sachinsudani/eduforge-ai";

export const EDUFORGE: Demo = {
    id: "eduforge",
    tabLabel: "EduForge AI - RAG tutor",
    eyebrow: "Personal project",
    title: "Ask a tutor that",
    titleAccent: "cites the lecture.",
    sub: "EduForge AI answers questions from a video course's subtitles and shows the timestamp behind each answer. I built the RAG pipeline from scratch, without LangChain. Pick a run.",
    chips: ["No LangChain", "Answers cite timestamps", "Next.js + NestJS"],
    scenariosLabel: "Tutor scenarios",
    windowTitle: "eduforge-ai / Intro to Databases",
    traceTitle: "Pipeline trace",
    callsLabel: "Calls",
    avatar: "AI",
    honesty: "Simulated replay with sample data. EduForge AI is a personal project.",
    repo: REPO,
    defaultFlow: 4,
    scenarios: SCENARIOS,
    flow: [
        { tag: "01", title: "Subtitle upload", line: "Instructors upload SRT or VTT files. The API queues a job and responds right away." },
        { tag: "02", title: "Bull worker", line: "A Bull worker on Redis parses timestamped cues, stores them in MongoDB and merges them into overlapping windows of about 45 seconds." },
        { tag: "03", title: "Embeddings", line: "Each window is embedded in batches with OpenAI text-embedding-3-small at 1024 dimensions." },
        { tag: "04", title: "Pinecone", line: "Vectors go to Pinecone with their text and timestamps. MongoDB stays the source of truth, so the index can be rebuilt." },
        { tag: "05", title: "Retrieval", line: "The top 5 windows come back by similarity. A relevance threshold drops weak matches." },
        { tag: "06", title: "Cited answer", line: "GPT-4o-mini answers only from the passages that passed, cites them as [#n] and streams the reply." },
        { tag: "Side lane", title: "Query log", line: "Every question is logged with its top score, citations and latency. Analytics shows content gaps: what to record next." },
    ],
};
