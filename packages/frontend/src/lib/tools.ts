import { registry } from '@/tools';
import type { ToolRegistryEntry } from '@/tools';

export type AiSdkTool = {
  name: string;
  description?: string;
  parameters?: Record<string, any>;
};

// Filter tools based on client env availability or visibility if needed
export function getAvailableTools(): AiSdkTool[] {
  return (registry as ToolRegistryEntry[])
    .filter(
      (entry: ToolRegistryEntry) => entry.manifest.visibility !== 'private'
    )
    .map(
      (entry: ToolRegistryEntry): AiSdkTool => ({
        name: entry.name,
        description: entry.manifest.description,
        parameters: entry.manifest.parameters as
          | Record<string, any>
          | undefined,
      })
    );
}

export async function executeToolByName(
  name: string,
  args: unknown,
  ctx: { signal?: AbortSignal } = {}
): Promise<unknown> {
  const entry = (registry as ToolRegistryEntry[]).find(
    (r: ToolRegistryEntry) => r.name === name
  );
  if (!entry) throw new Error(`Unknown tool: ${name}`);
  const mod = await entry.importFn();
  return mod.default.execute(args, ctx);
}
