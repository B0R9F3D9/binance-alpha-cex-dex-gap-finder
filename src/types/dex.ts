export interface DexPair {
	chainId: string;
	dexId: string;
	url: string;
	pairAddress: string;
	labels: string[];
	baseToken: {
		address: string;
		name: string;
		symbol: string;
	};
	quoteToken: {
		address: string;
		name: string;
		symbol: string;
	};
	priceNative: string;
	priceUsd: string;
	txns: {
		m5: {
			buys: number;
			sells: number;
		};
	};
	volume: {
		h24: number;
		h6: number;
		h1: number;
		m5: number;
	};
	priceChange: {
		h1: number;
		h6: number;
		h24: number;
	};
	liquidity: {
		usd: number;
		base: number;
		quote: number;
	};
	fdvMarketCap: {
		fdv: number;
		marketCap: number;
	};
	pairCreatedAt: number;
}
