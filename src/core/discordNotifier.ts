import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	Client,
	MessageFlags,
	TextChannel,
} from 'discord.js';

import type { Token } from '@/types/tokens';
import { getGmgnChain } from '@/utils/gmgn';

export class DiscordNotifier {
	private client: Client | null = null;
	private targetChannelId: string | null = null;

	setClient(client: Client) {
		this.client = client;
	}

	setTargetChannelId(channelId: string) {
		this.targetChannelId = channelId;
	}

	async sendPrintAlert(
		token: Token,
		gap: number,
		cexPrice: number,
		dexPrice: number,
		volume: number,
	) {
		if (!this.client || !this.targetChannelId) return;

		const channel = this.client.channels.cache.get(this.targetChannelId);
		if (!channel) {
			console.error(
				`Discord channel with ID ${this.targetChannelId} not found.`,
			);
			return;
		}
		if (!(channel instanceof TextChannel)) {
			console.error(`Channel ${this.targetChannelId} is not a text channel.`);
			return;
		}

		const message = [
			'# **PRINT ALERT**',
			`- Symbol: **${token.symbol}**`,
			`- Gap: **${gap.toFixed(2)}%**`,
			`- Direction: **${cexPrice > dexPrice ? 'DEX -> CEX' : 'CEX -> DEX'}**`,
			`- CEX: **$${cexPrice.toFixed(token.tradeDecimal)}**`,
			`- DEX: **$${dexPrice.toFixed(token.tradeDecimal)}**`,
			`- Volume: **${volume.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}**`,
		].join('\n');

		const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
			new ButtonBuilder()
				.setLabel('DEX')
				.setURL(
					`https://dexscreener.com/${token.chainName.toLowerCase()}/${token.contractAddress}`,
				)
				.setEmoji('1340480590918451280')
				.setStyle(ButtonStyle.Link),
			new ButtonBuilder()
				.setLabel('GMGN')
				.setEmoji('1340480796011532338')
				.setURL(
					`https://gmgn.ai/${getGmgnChain(token.chainName)}/token/${token.contractAddress}`,
				)
				.setStyle(ButtonStyle.Link),
			new ButtonBuilder()
				.setLabel('BINANCE')
				.setEmoji('1425213695696310302')
				.setURL(
					`https://www.binance.com/en/alpha/${token.chainName.toLowerCase()}/${token.contractAddress}`,
				)
				.setStyle(ButtonStyle.Link),
		);

		try {
			await channel.send({
				content: message,
				components: [row],
				options: {
					flags: MessageFlags.SuppressEmbeds,
				},
			});
		} catch (error) {
			console.error('Error sending Discord message:', error);
		}
	}
}

export const discordNotifier = new DiscordNotifier();
