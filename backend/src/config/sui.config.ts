import { SuiClient } from '@mysten/sui.js/client';

export const suiConfig = {
    network: process.env.SUI_NETWORK || 'testnet',
    rpcUrl: process.env.SUI_RPC_URL || 'https://fullnode.testnet.sui.io:443',
    packageId: process.env.PACKAGE_ID || '0x0',
};

export const getSuiClient = () => {
    return new SuiClient({ url: suiConfig.rpcUrl });
};
