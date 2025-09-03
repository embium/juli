import { executeToolByName } from './tools';
import {
  LanguageModelV2,
  LanguageModelV2Message,
  LanguageModelV2FunctionTool,
  LanguageModelV2ToolResultPart,
} from '@ai-sdk/provider';
import { MessageTextPart, MessageToolCalls } from '@/types/chat';
import { JsonToSseTransformStream } from 'ai';

export async function generateText(
  model: LanguageModelV2,
  messages: LanguageModelV2Message[],
  tools: LanguageModelV2FunctionTool[],
  onChunk?: (chunk: string) => void,
  maxSteps: number = 5
) {
  let fullResponse = '';

  for (let step = 0; step < maxSteps; step++) {
    const chat = await model.doStream({
      prompt: messages,
      tools,
    });

    const [assistantText, toolCalls]: [string, MessageToolCalls] =
      await processResponse(chat.stream, onChunk);

    if (step > 0) {
      fullResponse += '\n\n';
    }
    fullResponse += assistantText;

    // Append assistant's visible text (if any)
    if (assistantText && assistantText.trim().length > 0) {
      messages.push({
        role: 'assistant',
        content: [{ type: 'text', text: assistantText }],
      } as LanguageModelV2Message);
    }

    const toolCallList = Object.values(toolCalls ?? {});
    if (!toolCallList.length) {
      // No tool calls -> we are done
      return fullResponse;
    }

    // Execute tools and append tool results message
    const toolResults: LanguageModelV2ToolResultPart[] = [];
    for (const call of toolCallList) {
      const tool = tools.find((t) => t.name === call.function.name);
      if (!tool) continue;
      const args = safeParseJSON(call.function.arguments);
      const result = await executeToolByName(call.function.name, args);
      toolResults.push({
        type: 'tool-result',
        toolCallId: call.id,
        toolName: call.function.name,
        output: {
          type: 'text',
          value: typeof result === 'string' ? result : JSON.stringify(result),
        },
      });
    }

    if (toolResults.length > 0) {
      messages.push({
        role: 'tool',
        content: toolResults,
      } as LanguageModelV2Message);
    } else {
      break;
    }
  }
}

async function processResponse(
  response: any,
  onChunk?: (chunk: string) => void,
  nextStep: boolean = false
): Promise<[string, MessageToolCalls]> {
  let blockIndex = 0;
  let contentParts: MessageTextPart[] = [];
  const toolCalls: MessageToolCalls = {};
  let fullResponse = '';
  if (nextStep) {
    fullResponse += '\n\n';
    if (onChunk) {
      onChunk('\n\n');
    }
  }
  for await (const chunk of response) {
    if (chunk.type === 'text-delta') {
      if (!contentParts[blockIndex]) {
        contentParts[blockIndex] = { type: 'text', text: '' };
      } else if (
        contentParts[blockIndex] &&
        contentParts[blockIndex].type !== 'text'
      ) {
        contentParts[++blockIndex] = { type: 'text', text: '' };
      }

      contentParts[blockIndex].text += chunk.delta;
      fullResponse += chunk.delta;

      if (onChunk) {
        onChunk(chunk.delta);
      }
    } else if (chunk.type === 'tool-call') {
      toolCalls[chunk.toolCallId] = {
        id: chunk.toolCallId,
        function: {
          name: chunk.toolName,
          arguments: chunk.input,
        },
      };
    } else if (chunk.type === 'error') {
      const error = chunk.error;
      throw new Error(String(error));
    }
  }

  return [fullResponse, toolCalls];
}

function safeParseJSON(input: unknown): unknown {
  if (typeof input !== 'string') return input;
  try {
    return JSON.parse(input);
  } catch {
    return input;
  }
}
