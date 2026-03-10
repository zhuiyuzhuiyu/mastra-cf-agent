import { Agent } from '@mastra/core/agent';
import { createDeepSeek } from '@ai-sdk/deepseek';

export function createQaAgent(apiKey: string): Agent {
  const deepseek = createDeepSeek({ apiKey });

  return new Agent({
    id: 'qa-agent',
    name: 'QA Agent',
    instructions: 'You are a concise helpful assistant.',
    model: deepseek('deepseek-chat'),
  });
}
