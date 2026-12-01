// Preserve the existing validated submission and notary handlers. Their Astro
// imports are type-only; Cloudflare bindings remain the existing native API.
import type { APIContext } from "astro";
import { POST as intake } from "../../src/pages/api/intake";
import { POST as suggestion } from "../../src/pages/api/kc-suggest";
import { GET as readJournal, POST as writeJournal } from "../../src/pages/api/notary/records";
import { GET as journalSession } from "../../src/pages/api/notary/session";

export default {
    async fetch(request: Request): Promise<Response> {
        const path = new URL(request.url).pathname.replace(/\/$/, "");
        const ctx = { request } as APIContext;
        if (path === "/api/intake" && request.method === "POST") return intake(ctx);
        if (path === "/api/kc-suggest" && request.method === "POST") return suggestion(ctx);
        if (path === "/api/notary/records") {
            if (request.method === "GET") return readJournal(ctx);
            if (request.method === "POST") return writeJournal(ctx);
        }
        if (path === "/api/notary/session" && request.method === "GET") return journalSession(ctx);
        if (path === "/api/intake/export" || path === "/api/kc-suggest/export") {
            return new Response(JSON.stringify({ type: "about:blank", title: "Export moved", status: 410, detail: "Use the authenticated administration interface for new operational records." }), {
                status: 410, headers: { "content-type": "application/problem+json", "cache-control": "no-store" }
            });
        }
        return new Response("Not found or unsupported method", { status: 404, headers: { "cache-control": "no-store" } });
    }
};
