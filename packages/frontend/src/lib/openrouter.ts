import { ChatMessage, OpenRouterModel } from '@/types/chat';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { APICallError, streamText } from 'ai';
import { MessageTextPart, MessageToolCalls } from '@/types/chat';

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export class OpenRouterService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getModels(): Promise<OpenRouterModel[]> {
    try {
      const response = await fetch(`${OPENROUTER_BASE_URL}/models`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching models:', error);
      throw error;
    }
  }

  /**
   * Creates a chat completion with OpenRouter, supporting tool calls (function calls) in the stream.
   *
   * @param model - Model name
   * @param messages - Chat messages
   * @param onChunk - Called for normal assistant output (text chunks)
   * @param referer - Optional referer header
   * @param tools - Tool schema array
   * @param enableQualityScoring - Whether to compute quality metrics
   * @param onToolCall - Optional callback for detected tool calls
   */
  /**
   * Creates a chat completion with OpenRouter, supporting tool calls (function calls) in the stream.
   *
   * @param model - Model name
   * @param messages - Chat messages
   * @param onChunk - Called for normal assistant output (text chunks)
   * @param referer - Optional referer header
   * @param tools - Tool schema array
   * @param enableQualityScoring - Whether to compute quality metrics
   * @param onToolCall - Optional callback for detected tool calls. Should return the tool result (string or object).
   */
  async createChatCompletion(
    model: string,
    messages: ChatMessage[],
    onChunk?: (chunk: string) => void,
    tools?: any
  ): Promise<string> {
    try {
      const openRouter = createOpenAICompatible({
        name: 'openrouter',
        baseURL: OPENROUTER_BASE_URL,
        apiKey: this.apiKey,
      });

      let finalResponse = '';

      const response = streamText({
        model: openRouter(model),
        messages,
        temperature: 0.7,
        tools,
      });

      finalResponse = await processResponse(response, onChunk);
      console.log(await response.toolCalls);
      if ((await response.toolCalls).length > 0) {
        const nextResponse = streamText({
          model: openRouter(model),
          messages: [...messages, ...(await response.response).messages],
        });
        finalResponse += await processResponse(nextResponse, onChunk, true);
      }

      return finalResponse;
    } catch (error) {
      console.error('Error creating chat completion:', error);
      throw error;
    }
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await fetch(`${OPENROUTER_BASE_URL}/models`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  }
}

async function processResponse(
  response: any,
  onChunk?: (chunk: string) => void,
  finalStep: boolean = false
) {
  let blockIndex = 0;
  let contentParts: MessageTextPart[] = [];
  const toolCalls: MessageToolCalls = {};
  let fullResponse = '';
  if (finalStep) {
    fullResponse += '\n\n';
    if (onChunk) {
      onChunk('\n\n');
    }
  }
  for await (const chunk of response.fullStream) {
    if (chunk.type === 'text-delta') {
      if (!contentParts[blockIndex]) {
        contentParts[blockIndex] = { type: 'text', text: '' };
      } else if (
        contentParts[blockIndex] &&
        contentParts[blockIndex].type !== 'text'
      ) {
        contentParts[++blockIndex] = { type: 'text', text: '' };
      }

      contentParts[blockIndex].text += chunk.text;
      fullResponse += chunk.text;

      if (onChunk) {
        onChunk(chunk.text);
      }
    } else if (chunk.type === 'tool-call') {
      toolCalls[chunk.toolCallId] = {
        id: chunk.toolCallId,
        function: {
          name: chunk.toolName,
          arguments: JSON.stringify(chunk.args),
        },
      };
    } else if (chunk.type === 'error') {
      const error = chunk.error;
      if (APICallError.isInstance(error)) {
        throw new Error(error.responseBody);
      }
      throw new Error(String(error));
    }
  }

  return fullResponse;
}

export const getPopularModels = (): string[] => [
  'google/gemini-2.0-flash-001',
  'google/gemini-2.0-flash-lite-001',
  'google/gemini-2.5-flash-preview-05-20',
  'google/gemini-2.5-pro-preview',
  'openai/gpt-4o-mini',
  'openai/gpt-4o-2024-11-20',
  'openai/gpt-4.1',
  'openai/gpt-4.1-mini',
  'openai/gpt-4.1-nano',
  'openai/o3-mini',
  'openai/o4-mini',
  'anthropic/claude-opus-4',
  'anthropic/claude-sonnet-4',
  'anthropic/claude-3.7-sonnet',
  'anthropic/claude-3.5-sonnet',
  'meta-llama/llama-3.3-70b-instruct',
  'meta-llama/llama-4-scout',
  'meta-llama/llama-4-maverick',
  'deepseek/deepseek-chat-v3-0324:free',
  'deepseek/deepseek-r1-0528:free',
  'x-ai/grok-3-beta',
  'x-ai/grok-3-mini-beta',
  'moonshotai/kimi-k2:free',
];
