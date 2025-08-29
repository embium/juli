export type JsonSchema = Record<string, any>;

export type ToolManifest = {
  name: string;
  title?: string;
  description: string;
  parameters?: JsonSchema; // JSON Schema for AI SDK function params
  tags?: string[];
  visibility?: 'public' | 'private';
  version?: string;
  requiresEnv?: string[]; // envs required on client
};

export type ToolModule = {
  // default export must provide an execute function
  default: {
    execute: (
      args: unknown,
      ctx?: { signal?: AbortSignal }
    ) => Promise<unknown> | unknown;
  };
};

export type ToolRegistryEntry = {
  name: string;
  importFn: () => Promise<ToolModule>;
  manifest: ToolManifest;
};
