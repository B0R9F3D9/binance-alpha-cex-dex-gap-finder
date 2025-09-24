import type { Token } from '@/types/tokens';

export interface BotConfig {
	monitoringEnabled: boolean;
	tokens: Token[];
	minVolume: number;
	minGap: number;
	targetChannel: string;
}
