import { Client, TextChannel } from 'discord.js';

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
		symbol: string,
		gap: number,
		cexPrice: number,
		dexPrice: number,
		decimals: number,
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
			`- Symbol: **${symbol}**`,
			`- Gap: **${gap.toFixed(2)}%**`,
			`- Direction: **${cexPrice > dexPrice ? 'DEX -> CEX' : 'CEX -> DEX'}**`,
			`- CEX: **$${cexPrice.toFixed(decimals)}**`,
			`- DEX: **$${dexPrice.toFixed(decimals)}**`,
			`- Volume: **${volume.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}**`,
		].join('\n');

		try {
			await channel.send(message);
		} catch (error) {
			console.error('Error sending Discord message:', error);
		}
	}
}

export const discordNotifier = new DiscordNotifier();
