import { registry } from '@/tools';
import { jsonSchema, tool as aiTool, ToolSet } from 'ai';

export { registry } from './registry.gen';
export type { ToolRegistryEntry, ToolManifest, ToolModule } from './types';

export function buildTools() {
  const toolSet: ToolSet = {};
  for (const entry of registry) {
    if (!entry.manifest.parameters) continue;
    const schema = jsonSchema(entry.manifest.parameters);
    toolSet[entry.name] = aiTool({
      description: entry.manifest.description,
      inputSchema: schema,
      execute: async (args: any) => {
        const mod = await entry.importFn();
        return mod.default.execute(args);
      },
    });
  }
  return toolSet;
}
