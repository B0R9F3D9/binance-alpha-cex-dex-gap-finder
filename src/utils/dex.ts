import type { DexPair } from '@/types/dex';

// const cacheTime = 5 * 1000;
// let cache: Record<string, { dexPairs: DexPair[]; timestamp: number }> = {};

export async function getDexPairs(
	chain: string,
	tokens: string[],
): Promise<DexPair[]> {
	const response = await fetch(
		`https://api.dexscreener.com/tokens/v1/${chain}/${tokens.join(',')}`,
	);
	if (!response.ok) throw new Error(response.statusText);
	return (await response.json()) as DexPair[];
}

// export async function getDexPairs(
// 	chain: string,
// 	tokens: string[],
// ): Promise<DexPair[]> {
// 	const cacheKey = chain + tokens.join(',');
// 	const cached = cache[cacheKey];
// 	if (cached && Date.now() - cached.timestamp < cacheTime) {
// 		return cached.dexPairs;
// 	}

// 	const dexPairs = await fetchDexPairs(chain, tokens);
// 	cache[cacheKey] = { dexPairs, timestamp: Date.now() };
// 	return dexPairs;
// }
