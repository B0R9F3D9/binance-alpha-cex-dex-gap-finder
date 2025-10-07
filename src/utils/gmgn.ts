export function getGmgnChain(chain: string) {
	chain = chain.toLowerCase();
	switch (chain) {
		case 'solana':
			return 'sol';
		default:
			return chain;
	}
}
