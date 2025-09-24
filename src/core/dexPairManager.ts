import type { DexPair } from '@/types/dex';
import type { Token } from '@/types/tokens';
import { getDexPairs } from '@/utils/dex';

const DEX_REFETCH_INTERVAL = 5 * 1000;

export class DexPairManager {
	private dexPairs: DexPair[] = [];
	private tokens: Token[] = [];
	private intervalId: NodeJS.Timeout | null = null;
	private isFetching: boolean = false;

	setTokens(tokens: Token[]) {
		this.tokens = tokens;
	}

	start() {
		if (this.intervalId) return;
		this.refetchDexPairs();
		this.intervalId = setInterval(
			() => this.refetchDexPairs(),
			DEX_REFETCH_INTERVAL,
		);
		console.debug('DEX Pair Manager started.');
	}

	stop() {
		if (this.intervalId) {
			clearInterval(this.intervalId);
			this.intervalId = null;
		}
		this.dexPairs = [];
		this.isFetching = false;
		console.debug('DEX Pair Manager stopped.');
	}

	getDexPair(chainId: string, symbol: string): DexPair | undefined {
		return this.dexPairs.find(
			p => p.chainId === chainId.toLowerCase() && p.baseToken.symbol === symbol,
		);
	}

	private async refetchDexPairs() {
		if (this.isFetching) {
			console.debug('DEX Pair fetch already in progress. Skipping.');
			return;
		}
		this.isFetching = true;
		console.debug('Refetching DEX pairs...');

		try {
			const uniqueChains = Array.from(
				new Set(this.tokens.map(t => t.chainName.toLowerCase())),
			);
			const allPromises: Promise<DexPair[]>[] = [];

			const tokensByChain = new Map<string, Token[]>();
			this.tokens.forEach(t => {
				const chain = t.chainName.toLowerCase();
				if (!tokensByChain.has(chain)) {
					tokensByChain.set(chain, []);
				}
				tokensByChain.get(chain)?.push(t);
			});

			for (const chain of uniqueChains) {
				const tokensForChain = tokensByChain.get(chain);
				if (!tokensForChain || tokensForChain.length === 0) continue;

				const MAX_TOKENS_PER_BATCH = 30;
				const tokenBatches = Array.from(
					{ length: Math.ceil(tokensForChain.length / MAX_TOKENS_PER_BATCH) },
					(_, i) =>
						tokensForChain.slice(
							i * MAX_TOKENS_PER_BATCH,
							(i + 1) * MAX_TOKENS_PER_BATCH,
						),
				);

				const batchPromises = tokenBatches.map(batch =>
					getDexPairs(
						chain,
						batch.map(t => t.contractAddress),
					),
				);
				allPromises.push(...batchPromises);
			}

			this.dexPairs = (await Promise.all(allPromises)).flat();
			console.debug(`Fetched ${this.dexPairs.length} DEX pairs.`);
		} catch (error) {
			console.error('Error refetching DEX pairs:', error);
		} finally {
			this.isFetching = false;
		}
	}
}

export const dexPairManager = new DexPairManager();
