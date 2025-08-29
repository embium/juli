export interface Attachment {
  id: string;
  filename: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  isOptimistic?: boolean;
  isStreaming?: boolean;
  isLoading?: boolean;
  attachments?: Attachment[];
}

export interface ModelResponse {
  model: string;
  content: string;
  isStreaming?: boolean;
  isLoading?: boolean;
  error?: string;
  responseTime?: number;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  messages?: Message[];
}

export interface Profile {
  id: string;
  email: string;
  openrouterApiKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OpenRouterModel {
  id: string;
  name: string;
  description: string;
  pricing: {
    prompt: string;
    completion: string;
  };
  context_length: number;
  architecture: {
    modality: string;
    tokenizer: string;
    instruct_type: string;
  };
  top_provider: {
    max_completion_tokens: number;
  };
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface MultiModelRequest {
  message: string;
  models: string[];
  conversationId?: string;
  attachments?: Attachment[];
}

export type MessageTextPart = { type: 'text'; text: string };

export type MessageToolCalls = { [key: string]: MessageToolCall };

export type MessageToolCall = {
  id: string;
  function: {
    name: string;
    arguments: string;
  };
};

export interface ToolInfo {
  serverId: string;
  toolName: string;
  description: string;
  parameters: string; // JSON string
}
