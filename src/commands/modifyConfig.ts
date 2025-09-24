import { SlashCommandBuilder } from '@discordjs/builders';
import { ChatInputCommandInteraction } from 'discord.js';

import { configManager } from '@/core/configManager';
import { wsManager } from '@/core/wsManager';
import type { BotConfig } from '@/types/config';
import { getTokenList } from '@/utils/tokens';

export const data = new SlashCommandBuilder()
	.setName('modify-config')
	.setDescription('Modify config')
	.addStringOption(option =>
		option
			.setName('tokens')
			.setDescription('Token list(e.g. "SAROS,BOB")')
			.setRequired(false),
	)
	.addNumberOption(option =>
		option
			.setName('min-volume')
			.setDescription('Minimum volume in $(e.g. 100)')
			.setRequired(false),
	)
	.addNumberOption(option =>
		option
			.setName('min-gap')
			.setDescription('Minimum gap in %(e.g. 1)')
			.setRequired(false),
	);

export async function execute(interaction: ChatInputCommandInteraction) {
	const tokens = interaction.options.getString('tokens');
	const minVolume = interaction.options.getNumber('min-volume');
	const minGap = interaction.options.getNumber('min-gap');

	const updates: Partial<BotConfig> = {};
	if (tokens) {
		updates.tokens = [];
		const tokenList = await getTokenList();
		for (let symbol of tokens.split(',')) {
			symbol = symbol.trim();
			const token = tokenList.find(
				t => t.symbol.toLowerCase() === symbol.toLowerCase(),
			);
			if (token) updates.tokens.push(token);
		}
	}
	if (minVolume) updates.minVolume = minVolume;
	if (minGap) updates.minGap = minGap;

	if (Object.keys(updates).length === 0) {
		return await interaction.reply({
			content: 'Please specify at least one parameter to update',
			flags: 64,
		});
	}

	configManager.updateConfig(updates);

	if (configManager.getConfig().monitoringEnabled) {
		wsManager.stopMonitoring();
		wsManager.startMonitoring();
		return await interaction.reply({
			content:
				'Config updated\nMonitoring restarted\n' +
				configManager.getConfigString(),
		});
	}

	await interaction.reply({
		content: 'Config updated\n' + configManager.getConfigString(),
	});
}
