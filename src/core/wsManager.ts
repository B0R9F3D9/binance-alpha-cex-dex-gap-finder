import { configManager } from '@/core/configManager';
import { dexPairManager } from '@/core/dexPairManager';
import { discordNotifier } from '@/core/discordNotifier';
import type { BotConfig } from '@/types/config';
import { type AggTrade, isAggTrade } from '@/types/trade';

class WebSocketManager {
	private ws: WebSocket | null = null;
	private config: BotConfig | null = null;

	private reconnectInterval = 5 * 1000;

	startMonitoring() {
		this.config = configManager.getConfig();
		if (this.config.tokens.length === 0)
			throw new Error('No tokens configured');

		discordNotifier.setTargetChannelId(this.config.targetChannel);
		dexPairManager.setTokens(this.config.tokens);
		dexPairManager.start();
		this.connectWebSocket();
	}

	stopMonitoring() {
		if (this.ws) {
			this.ws.close();
			this.ws = null;
		}
		dexPairManager.stop();
		discordNotifier.setTargetChannelId('');
		this.config = null;
		console.debug('WebSocketManager stopped.');
	}

	private scheduleReconnect() {
		setTimeout(() => {
			this.connectWebSocket();
		}, this.reconnectInterval);
	}

	private connectWebSocket() {
		if (
			this.ws &&
			(this.ws.readyState === WebSocket.OPEN ||
				this.ws.readyState === WebSocket.CONNECTING)
		)
			return;

		try {
			this.ws = new WebSocket('wss://nbstream.binance.com/w3w/wsa/stream');

			this.ws.onopen = () => {
				console.debug('WebSocket connection established');
				this.sendSubscribeMessage();
				console.debug('Subscribed to token trades');
			};

			this.ws.onmessage = async event => {
				await this.handleWebSocketMessage(event.data.toString());
			};

			this.ws.onclose = event => {
				console.debug('WebSocket connection closed:', event.code, event.reason);
				this.scheduleReconnect();
			};

			this.ws.onerror = error => {
				console.error('WebSocket error:', error);
				this.ws?.close();
			};
		} catch (error) {
			console.error('Failed to connect to WebSocket:', error);
			this.scheduleReconnect();
		}
	}

	private sendSubscribeMessage() {
		if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.config) {
			console.error(
				'WebSocket not connected or config not loaded. Cannot subscribe.',
			);
			return;
		}
		this.ws.send(
			JSON.stringify({
				method: 'SUBSCRIBE',
				params: this.config.tokens.map(
					s => `${s.alphaId.toLowerCase()}usdt@aggTrade`,
				),
				id: 1,
			}),
		);
	}

	private async handleWebSocketMessage(data: string) {
		try {
			const parsed = JSON.parse(data);
			if (isAggTrade(parsed)) {
				await this.onAggTrade(parsed);
			} else if (
				typeof parsed === 'object' &&
				parsed !== null &&
				parsed.id === 1 &&
				Object.keys(parsed).length === 1
			) {
				console.debug('WebSocket subscription acknowledged');
			} else {
				console.warn('Unhandled WebSocket message:', parsed);
			}
		} catch (error) {
			console.error(
				'Error handling WebSocket message or parsing JSON:',
				error,
				'Original data:',
				data.substring(0, 200) + '...',
			);
		}
	}

	private async onAggTrade(trade: AggTrade) {
		if (!this.config) {
			console.error(
				'WebSocketManager not fully initialized during onAggTrade.',
			);
			return;
		}

		const id = trade.data.s.split('USDT')[0];
		const cexPair = this.config.tokens.find(t => t.alphaId === id);
		if (!cexPair) {
			console.debug(`CEX pair not found for ${id}`);
			return;
		}

		const cexPrice = Number(trade.data.p);
		const volume = Number(trade.data.q) * cexPrice;
		if (volume < this.config.minVolume) return;

		const dexPair = dexPairManager.getDexPair(
			cexPair.chainName,
			cexPair.symbol,
		);
		if (!dexPair) {
			console.debug(
				`DEX pair not found for ${cexPair.symbol} on chain ${cexPair.chainName}`,
			);
			return;
		}
		const dexPrice = Number(dexPair.priceUsd);

		if (!isFinite(dexPrice) || !isFinite(cexPrice) || !isFinite(volume)) {
			console.warn(
				`Invalid price or volume for ${cexPair.symbol}: CEX=${cexPrice}, DEX=${dexPrice}, Vol=${volume}`,
			);
			return;
		}

		const gap = ((cexPrice - dexPrice) / dexPrice) * 100;
		console.debug(
			`Gap for ${cexPair.symbol}: ${gap.toFixed(2)}% (cex ${cexPrice} : dex ${dexPrice})`,
		);
		if (Math.abs(gap) < this.config.minGap) return;

		try {
			await discordNotifier.sendPrintAlert(
				cexPair.symbol,
				gap,
				cexPrice,
				dexPrice,
				cexPair.tradeDecimal,
				volume,
			);
		} catch (error) {
			console.error(
				`Failed to send notification for ${cexPair.symbol}:`,
				error,
			);
		}
	}
}

export const wsManager = new WebSocketManager();
