export type Draft = { vendor: string; date: string; amount: string; account: string; memo: string };

export type TraceItem = {
    id: number;
    kind: "plan" | "tool" | "note";
    text?: string;
    name?: string;
    args?: string;
    result?: string;
    dur?: number;
    ranks?: Rank[];
    status: "running" | "done" | "skip";
};

export type ApprovalCard = {
    kind: "approval";
    draft: Draft;
    status: "pending" | "approved" | "posted" | "rejected";
    left: number;
    postedTitle?: string;
    postedDetail?: string;
};

export type QuestionCard = {
    kind: "question";
    q: string;
    options: { label: string; detail: string }[];
    chosen: number | null;
    left: number;
};

export type Rank = { ref: string; score: number; kept: boolean };

export type Source = { n: number; lecture: string; range: string; text: string };

export type SourcesCard = { kind: "sources"; items: Source[] };

export type UploadCard = {
    kind: "upload";
    file: string;
    cues: [number, number];
    windows: [number, number];
    embedded: [number, number];
    upserted: [number, number];
    ready: boolean;
};

export type RunState = {
    userText: string;
    attachment: string;
    reply: string;
    streaming: boolean;
    trace: TraceItem[];
    card: ApprovalCard | QuestionCard | SourcesCard | UploadCard | null;
    elapsed: number;
    status: "idle" | "running" | "waiting" | "done";
};

const EMPTY: RunState = {
    userText: "",
    attachment: "",
    reply: "",
    streaming: false,
    trace: [],
    card: null,
    elapsed: 0,
    status: "idle",
};

export type Api = {
    user(text: string, attachment?: string): Promise<void>;
    plan(text: string): Promise<void>;
    tool(name: string, args: string, result: string, dur: number, extra?: ToolExtra): Promise<void>;
    note(text: string): void;
    say(text: string): Promise<void>;
    approve(draft: Draft): Promise<boolean>;
    posted(title: string, detail: string): void;
    ask(q: string, options: { label: string; detail: string }[]): Promise<number>;
    sources(items: Source[]): void;
    upload(patch: Partial<Omit<UploadCard, "kind">>): void;
    pause(ms: number): Promise<void>;
    finish(): void;
};

export type Scenario = { id: string; label: string; hint: string; run: (a: Api) => Promise<void> };

/** ranks: scored list under a result. progress: called with 0..1 while the step runs for animMs. */
export type ToolExtra = { ranks?: Rank[]; progress?: (f: number) => void; animMs?: number };

export type Demo = {
    id: "brain" | "eduforge";
    tabLabel: string;
    eyebrow: string;
    title: string;
    titleAccent: string;
    sub: string;
    chips: string[];
    scenariosLabel: string;
    windowTitle: string;
    traceTitle: string;
    callsLabel: string;
    avatar: string;
    honesty: string;
    repo?: string;
    flow: { tag: string; title: string; line: string }[];
    defaultFlow: number;
    scenarios: Scenario[];
};
