import type { BotConfig } from '@/types/config';

export const defaultConfig: BotConfig = {
	monitoringEnabled: false,
	minVolume: 100,
	minGap: 1,
	tokens: [],
	targetChannel: '',
};

class ConfigManager {
	private config: BotConfig;

	constructor() {
		this.config = defaultConfig;
	}

	getConfig(): BotConfig {
		return this.config;
	}

	updateConfig(updates: Partial<BotConfig>) {
		console.debug('Updating config:', updates);
		this.config = { ...this.config, ...updates };
	}

	getConfigString() {
		const { monitoringEnabled, tokens, minGap, minVolume, targetChannel } =
			this.config;

		return (
			'**Current config:**\n' +
			[
				`- Monitoring: **${monitoringEnabled ? 'Yes' : 'No'}**`,
				`- Tokens: **${tokens.length ? tokens.map(t => t.symbol).join(', ') : 'None'}**`,
				`- Min volume: **${minVolume.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}**`,
				`- Min gap: **${minGap.toFixed(2)}%**`,
				`- Channel: **${targetChannel ? `<#${targetChannel}>` : 'None'}**`,
			].join('\n')
		);
	}
}

export const configManager = new ConfigManager();
