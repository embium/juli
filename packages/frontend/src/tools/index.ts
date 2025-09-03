import { registry } from '@/tools';
import { dynamicTool, jsonSchema, tool, ToolSet } from 'ai';
import { executeToolByName } from '@/lib/tools';

export { registry } from './registry.gen';
export type { ToolRegistryEntry, ToolManifest, ToolModule } from './types';

export function buildTools() {
  const toolSet: ToolSet = {};
  for (const entry of registry) {
    if (!entry.manifest.parameters) continue;
    const schema = jsonSchema(entry.manifest.parameters);
    toolSet[entry.manifest.name] = tool({
      description: entry.manifest.description,
      inputSchema: schema,
      execute: async (args) => {
        try {
          return await executeToolByName(entry.name, args);
        } catch (error) {
          console.error('Error executing tool:', error);
          throw error;
        }
      },
    });
  }
  return toolSet;
}
