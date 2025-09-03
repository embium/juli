import { openai } from '@ai-sdk/openai';
import { streamText, UIMessage, convertToModelMessages, ToolSet } from 'ai';
import { getModel } from '@/lib/model-registry';
import { buildTools } from '@/tools';

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    system,
    messages,
  }: {
    system: string;
    messages: UIMessage[];
  } = await req.json();
  const model = getModel('openai-compatible:moonshotai/kimi-k2:free');
  const tools = buildTools();
  const convertedMessages = convertToModelMessages(messages);
  const result = streamText({
    model,
    system,
    messages: convertedMessages,
    tools,
  });

  return result.toUIMessageStreamResponse();
}
