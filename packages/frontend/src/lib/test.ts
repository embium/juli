import { OpenRouterService } from './openrouter';
import { buildTools } from '../tools';

const openRouterService = new OpenRouterService(
  process.env.OPENROUTER_API_KEY!
);

export async function test() {
  const tools = buildTools();

  const chat = await openRouterService.createChatCompletion(
    'moonshotai/kimi-k2:free',
    [
      {
        role: 'user',
        content:
          'You are required to calculate 100+119291 using the calculate tool, nothing else!',
      },
    ],
    undefined,
    tools
  );
  console.log(chat);
}
