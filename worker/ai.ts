export const MODEL = '@cf/openai/gpt-oss-120b';

export type AskAi = <T>(prompt: string, schema: object, temperature: number) => Promise<T>;

type Reply = {
  response?: unknown;
  choices?: { message?: { content?: string | null } }[];
  output?: { type: string; content?: { text?: string }[] }[];
};

/** Models on Workers AI answer in one of three shapes. */
export function readReply(reply: Reply): unknown {
  const message = reply.output?.find((item) => item.type === 'message');
  const answer = reply.response ?? reply.choices?.[0]?.message?.content ?? message?.content?.[0]?.text;
  if (typeof answer !== 'string') {
    if (answer && typeof answer === 'object') return answer;
    throw new Error('The AI returned no answer');
  }
  const clean = answer.replace(/\u00ad/g, '');
  const json = clean.slice(clean.indexOf('{'), clean.lastIndexOf('}') + 1);
  return JSON.parse(json);
}

/** Workers AI can leave a request open for good, so give up after a while. */
export async function withTimeout<T>(work: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('The AI took too long')), milliseconds);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function workersAi(ai: Ai, model: string = MODEL): AskAi {
  return async <T>(prompt: string, schema: object, temperature: number) => {
    const request = ai.run(model as keyof AiModels, {
      messages: [
        { role: 'user', content: `${prompt}\n\nAnswer only with JSON that matches this schema:\n${JSON.stringify(schema)}` },
      ],
      response_format: { type: 'json_schema', json_schema: { name: 'answer', schema, strict: true } },
      max_tokens: 6000,
      temperature,
    } as never);
    const reply = await withTimeout(request, 90_000);
    return readReply(reply as Reply) as T;
  };
}
