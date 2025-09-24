import type { Token, TokenListResponse } from '@/types/tokens';

const cacheTime = 5 * 60 * 1000;
let lastUpdate = 0;
let tokenList: Token[] = [];

async function fetchTokenList(): Promise<Token[]> {
	const response = await fetch(
		'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list',
	);
	const data = (await response.json()) as TokenListResponse;
	if (data.code !== '000000' || !data.success) throw new Error(data.message);
	return data.data;
}

export async function getTokenList(): Promise<Token[]> {
	if (Date.now() - lastUpdate > cacheTime) {
		tokenList = await fetchTokenList();
		lastUpdate = Date.now();
	}
	return tokenList;
}
