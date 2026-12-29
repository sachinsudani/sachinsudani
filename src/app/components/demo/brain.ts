import type { Demo, Draft, Scenario } from "./types";

/* ---------- scripted runs (all data is invented) ---------- */

const BILL: Draft = {
    vendor: "Northwind Supplies",
    date: "2026-08-14",
    amount: "$1,240.00",
    account: "Packaging & Supplies",
    memo: "Invoice NW-20418",
};

const SCENARIOS: Scenario[] = [
    {
        id: "ask",
        label: "Ask the books",
        hint: "Read-only tools, no write",
        run: async (a) => {
            await a.user("How much did Maple Street Bakery spend on packaging last quarter? Is it up?");
            await a.plan("Pull Q3 and Q2 expenses, then find the biggest entry. Read-only, so no approval needed.");
            await a.tool(
                "get_financial_report",
                '{ client: "maple-street-bakery", report: "expenses_by_account", period: "2026-Q3" }',
                "Packaging & Supplies: $3,862.40",
                214,
            );
            await a.tool(
                "get_financial_report",
                '{ client: "maple-street-bakery", report: "expenses_by_account", period: "2026-Q2" }',
                "Packaging & Supplies: $3,448.10",
                198,
            );
            await a.tool(
                "find_ledger_entries",
                '{ account: "Packaging & Supplies", period: "2026-Q3", sort: "amount_desc", limit: 1 }',
                "41 entries. Largest: Northwind Supplies, $1,240.00, Aug 14",
                163,
            );
            await a.say(
                "Maple Street Bakery spent $3,862.40 on Packaging & Supplies in Q3 2026. That is $414.30 (12%) more than Q2.",
            );
            await a.say("The largest entry was $1,240.00 to Northwind Supplies on Aug 14. I only read the books. Nothing was changed.");
            a.finish();
        },
    },
    {
        id: "bill",
        label: "Bill PDF to draft entry",
        hint: "Read, check, draft, approve, post",
        run: async (a) => {
            await a.user("Please enter this bill for Maple Street Bakery.", "northwind-bill-0814.pdf");
            await a.plan("Read the PDF, check for a duplicate, create a draft bill, then ask before posting.");
            await a.tool(
                "read_document",
                '{ file: "northwind-bill-0814.pdf" }',
                "Northwind Supplies, $1,240.00, dated Aug 14, due Sep 13",
                842,
            );
            await a.tool(
                "check_duplicate",
                '{ vendor: "Northwind Supplies", amount: 1240.00, window_days: 90 }',
                "No matching bill or payment found",
                121,
            );
            await a.tool(
                "create_draft_bill",
                '{ vendor: "Northwind Supplies", date: "2026-08-14", amount: 1240.00, account: "Packaging & Supplies" }',
                "Draft DR-0071 created. Not posted yet",
                176,
            );
            await a.say("I read the bill and found no duplicate. I made a draft. Please check it before I post.");
            const ok = await a.approve(BILL);
            if (ok) {
                await a.tool("post_to_ledger", '{ draft: "DR-0071", target: "quickbooks" }', "Bill posted. PDF attached", 389);
                a.posted("Posted to QuickBooks", "Bill DR-0071 for Northwind Supplies, $1,240.00");
                await a.say("Done. The bill is posted to QuickBooks with the PDF attached.");
            } else {
                a.note("Rejected by the user. No write was made.");
                await a.say("Nothing was posted. The draft stays open so you can edit it.");
            }
            a.finish();
        },
    },
    {
        id: "ask-first",
        label: "Asks instead of guessing",
        hint: "Two vendors match, so it asks",
        run: async (a) => {
            await a.user("Record the $86.20 supplier charge from last Tuesday for Maple Street Bakery.");
            await a.plan("Two vendors could be named 'supplier'. Look them up first. Do not guess.");
            await a.tool(
                "find_ledger_entries",
                '{ query: "supplier", amount: 86.20, date: "2026-08-11" }',
                "2 vendors match: Northwind Supplies, Northgate Supply Co.",
                148,
            );
            const pick = await a.ask("Which vendor is this charge from?", [
                { label: "Northwind Supplies", detail: "Packaging. Last paid Aug 2" },
                { label: "Northgate Supply Co.", detail: "Cleaning. Last paid Jun 19" },
            ]);
            const vendor = pick === 0 ? "Northwind Supplies" : "Northgate Supply Co.";
            const account = pick === 0 ? "Packaging & Supplies" : "Cleaning & Sanitation";
            await a.tool(
                "check_duplicate",
                `{ vendor: "${vendor}", amount: 86.20, window_days: 30 }`,
                "No matching entry found",
                109,
            );
            await a.tool(
                "create_draft_bill",
                `{ vendor: "${vendor}", date: "2026-08-11", amount: 86.20, account: "${account}" }`,
                "Draft DR-0072 created. Not posted yet",
                171,
            );
            await a.say(`Thanks. I used ${vendor}. The draft is ready for your approval.`);
            const ok = await a.approve({
                vendor,
                date: "2026-08-11",
                amount: "$86.20",
                account,
                memo: "Supplier charge",
            });
            if (ok) {
                await a.tool("post_to_ledger", '{ draft: "DR-0072", target: "quickbooks" }', "Entry posted", 342);
                a.posted("Posted to QuickBooks", `Entry DR-0072 for ${vendor}, $86.20`);
                await a.say("Done. The charge is posted.");
            } else {
                a.note("Rejected by the user. No write was made.");
                await a.say("Nothing was posted. The draft stays open.");
            }
            a.finish();
        },
    },
];

export const BRAIN: Demo = {
    id: "brain",
    tabLabel: "Xenett Brain - AI agent",
    eyebrow: "Agent in production",
    title: "Watch my agent",
    titleAccent: "do the books.",
    sub: "Xenett Brain reads a client's books, drafts entries, and posts only after a person says yes. Pick a run. Click the buttons.",
    chips: ["Live since Oct 2026", "70+ tools", "3,000+ unit tests"],
    scenariosLabel: "Agent scenarios",
    windowTitle: "xenett-brain / run / Maple Street Bakery",
    traceTitle: "Agent trace",
    callsLabel: "Tool calls",
    avatar: "XB",
    honesty: "Simulated replay with sample data. The real agent runs inside Xenett.",
    defaultFlow: 1,
    scenarios: SCENARIOS,
    flow: [
        { tag: "01", title: "Chat over SSE", line: "Replies stream to the browser word by word over server-sent events, so the chat feels instant." },
        { tag: "02", title: "Agent loop", line: "Claude, through the Vercel AI SDK, picks a tool, reads the result and repeats until the job is done." },
        { tag: "03", title: "70+ tenant-scoped tools", line: "Every tool is limited to one tenant, so the agent only sees the client you are working on." },
        { tag: "04", title: "Approval gate", line: "Writes stop here. Duplicate checks run first, then a person approves or rejects. Nothing posts without a yes." },
        { tag: "05", title: "Ledger", line: "Approved entries post to QuickBooks or Xero. Posted entries can be edited in bulk, field by field, or unlinked from payments." },
        { tag: "Side lane", title: "BullMQ workers", line: "Uploaded statements, bills and receipts are read by BullMQ and Redis workers. One image runs in two modes, api and worker." },
    ],
};
