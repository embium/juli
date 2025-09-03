import { buildTools } from '@/tools';
import { getModel } from './utils/registry';
import { generateText } from './generateText';

export async function test() {
  const initialUser = [
    {
      role: 'user' as const,
      content: [
        {
          type: 'text' as const,
          text: 'Calculate 13294324+1231234 using the calculate tool and give me the result.',
        },
      ],
    },
  ];

  const tools = buildTools();

  const model = getModel('openai-compatible:moonshotai/kimi-k2:free');
  const result = await generateText(model, initialUser, tools, (chunk) => {
    console.log(chunk);
  });
  console.log(result);
}
