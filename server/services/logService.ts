import { computeCostRub } from '../config/constants.ts';
import { getRuntimeProTalkConfig } from '../config/runtimeConfig.ts';
import { dbRepository } from '../db/postgresClient.ts';

export interface BotLogInput {
  channelId: string;
  userSocialId: string;
  userMessage: string;
  botReply: string;
  channelName: string;
  llm?: string;
  serverName?: string;
  tokensTotal?: number;
  tokensInSource?: number;
  tokensOutSource?: number;
  tokensUser?: number;
  functionError?: string;
  functionCallParams?: Record<string, unknown> | string;
}

/**
 * Persists every ProTalk bot / Nano Banana 3 request, reply, error, and RUB cost into `logs`.
 * Never writes actual API keys or tokens — always stores redacted `[db]` / `[env]`.
 */
export async function logBotInteraction(input: BotLogInput): Promise<void> {
  try {
    const cfg = await getRuntimeProTalkConfig();
    const tokensTotal = Number(input.tokensTotal || 0);
    const rub = computeCostRub(tokensTotal);

    const serializedParams =
      typeof input.functionCallParams === 'string'
        ? input.functionCallParams.slice(0, 4000)
        : input.functionCallParams
        ? JSON.stringify(input.functionCallParams).slice(0, 4000)
        : '';

    await dbRepository.insertLog({
      channelId: input.channelId.slice(0, 120),
      userSocialId: input.userSocialId.slice(0, 120),
      userMessage: input.userMessage.slice(0, 8000),
      botReply: input.botReply.slice(0, 16000),
      channelName: input.channelName.slice(0, 120),
      botId: String(cfg.botId || ''),
      llm: (input.llm || 'protalk-async').slice(0, 120),
      apiKey: cfg.tokenSource === 'db' ? '[db]' : cfg.tokenSource === 'env' ? '[env]' : '[unset]',
      tokensTotal,
      tokensInSource: Number(input.tokensInSource || 0),
      tokensOutSource: Number(input.tokensOutSource || 0),
      functionError: (input.functionError || '').slice(0, 4000),
      functionCallParams: serializedParams,
      serverName: (input.serverName || cfg.apiBaseUrl).slice(0, 200),
      tokensUser: Number(input.tokensUser || 0),
      rub,
    });
  } catch (err) {
    console.error('Предупреждение: не удалось записать строку в таблицу logs:', err);
  }
}
