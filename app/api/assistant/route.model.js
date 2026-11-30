import { createAssistant } from "../../../lib/model-server.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const assistant = createAssistant();

export function GET() {
  return assistant.status();
}

export function POST(request) {
  return assistant.request(request);
}
