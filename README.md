# Mini Sui NFT Marketplace dApp

A simple NFT marketplace built on Sui blockchain with Move smart contracts and a Nest.js backend for event indexing.

## Architecture

See [architecture.md](./architecture.md) for a detailed architecture diagram showing the flow between smart contracts, backend, and clients.

## Features

### Move Smart Contract
- ✅ Mint NFTs with metadata (name, description, URL)
- ✅ List NFTs for sale on marketplace
- ✅ Buy NFTs with SUI tokens
- ✅ Transfer NFTs to other addresses
- ✅ Update NFT metadata (owner only)
- ✅ Delist NFTs from marketplace
- ✅ Event emissions for all state changes

### Backend API
- ✅ Event indexing from Sui blockchain
- ✅ PostgreSQL database for listings and NFT data
- ✅ REST API with 3 core endpoints:
  - `GET /listings` - Query active NFT listings
  - `POST /mint` - Create mint transaction
  - `POST /buy` - Create purchase transaction
- ✅ Additional helper endpoints for NFT queries and events

## Prerequisites

- **Sui CLI** - [Installation Guide](https://docs.sui.io/build/install)
- **Node.js** v18+ and npm
- **PostgreSQL** database
- **Sui Wallet** (for testnet)

## Installation

### 1. Clone Repository

```bash
git clone <repository-url>
cd nftmarket
```

### 2. Install Sui CLI

Follow the official Sui documentation to install the CLI:
```bash
cargo install --locked --git https://github.com/MystenLabs/sui.git --branch devnet sui
```

Configure for testnet:
```bash
sui client new-env --alias testnet --rpc https://fullnode.testnet.sui.io:443
sui client switch --env testnet
```

### 3. Deploy Smart Contract

Build the Move contract:
```bash
sui move build
```

Publish to testnet:
```bash
sui client publish --gas-budget 100000000
```

**Important:** Save the Package ID from the output. You'll need it for the backend configuration.

Example output:
```
Published Objects:
  PackageID: 0xabcd1234...
```

### 4. Setup Backend

Navigate to backend directory:
```bash
cd backend
npm install
```

Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and update:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/nftmarket"
PACKAGE_ID=0xYOUR_PACKAGE_ID_HERE  # From step 3
SUI_NETWORK=testnet
SUI_RPC_URL=https://fullnode.testnet.sui.io:443
PORT=3000
POLLING_INTERVAL_MS=5000
```

Setup database:
```bash
npx prisma generate
npx prisma migrate dev --name init
```

Start the backend:
```bash
npm run start:dev
```

The API will be available at `http://localhost:3000`

## API Usage

### Get Active Listings

```bash
curl http://localhost:3000/listings
```

Query parameters:
- `active` - Filter by active status (default: true)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)

Response:
```json
{
  "data": [{
    "id": "listing_id",
    "nft": {
      "id": "nft_id",
      "name": "Cool NFT",
      "description": "Description",
      "url": "https://...",
      "owner": "0x...",
      "creator": "0x..."
    },
    "price": "1000000000",
    "seller": "0x...",
    "createdAt": "2025-11-30T..."
  }],
  "total": 5,
  "page": 1,
  "limit": 10
}
```

### Create Mint Transaction

```bash
curl -X POST http://localhost:3000/mint \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My NFT",
    "description": "A cool NFT",
    "url": "https://example.com/nft.png",
    "signerAddress": "0xYOUR_ADDRESS"
  }'
```

Response:
```json
{
  "transactionBytes": "base64_encoded_transaction",
  "message": "Sign and submit this transaction with your Sui wallet"
}
```

**Next steps:**
1. Take the `transactionBytes`
2. Sign with your Sui wallet
3. Submit to the network

### Create Buy Transaction

```bash
curl -X POST http://localhost:3000/buy \
  -H "Content-Type: application/json" \
  -d '{
    "listingId": "0xLISTING_ID",
    "buyerAddress": "0xYOUR_ADDRESS"
  }'
```

Response:
```json
{
  "transactionBytes": "base64_encoded_transaction",
  "nftId": "0x...",
  "price": "1000000000"
}
```

### Additional Endpoints

**Get NFT by ID:**
```bash
curl http://localhost:3000/nfts/0xNFT_ID
```

**Get NFTs by owner:**
```bash
curl http://localhost:3000/nfts/owner/0xOWNER_ADDRESS
```

**Get recent events:**
```bash
curl http://localhost:3000/events?limit=20
```

## Testing the Contract

Run Move contract tests:
```bash
sui move test
```

**Note:** There may be test framework issues with the current Sui version. The contract builds successfully and can be deployed.

## What Was Built

### Smart Contract (`sources/nftmarket.move`)
- **NFT Struct** - Stores NFT metadata with unique IDs
- **Listing Struct** - Marketplace listings with pricing
- **Public Functions:**
  - `mint_nft()` - Create new NFTs
  - `list_nft()` - List NFTs for sale
  - `buy_nft()` - Purchase listed NFTs
  - `transfer_nft()` - Transfer ownership
  - `update_nft_metadata()` - Update NFT properties
  - `delist_nft()` - Remove from marketplace
- **Events:** NFTMinted, NFTListed, NFTSold, NFTTransferred, NFTDelisted

### Backend Service (`backend/`)
- **Event Indexer** - Continuously polls Sui blockchain for events
- **Database Models** - NFTs, Listings, Events (PostgreSQL)
- **REST API** - 3 core endpoints + helpers
- **Transaction Builder** - Creates unsigned transactions for client signing

### Documentation
- Architecture diagram
- Complete setup guide
- API documentation
- Deployment instructions

## Limitations

1. **No Frontend** - This is a backend + smart contract implementation only. A web frontend would need to be built separately to provide a complete user experience.

2. **Basic Listing Management** - Only simple fixed-price listings. No support for:
   - Auctions
   - Dutch auctions
   - Offers/bidding
   - Batch operations

3. **No Royalty System** - No creator royalties on secondary sales

4. **Simplified Payment** - Assumes SUI token payments only. No support for other tokens or payment splitting.

5. **Event Polling** - Uses polling instead of real-time WebSocket subscriptions for event indexing. This may have a slight delay (default 5 seconds).

6. **No Authentication** - API endpoints are open. Production deployment would need:
   - Rate limiting
   - API authentication
   - User sessions

7. **Testnet Only** - Built for Sui testnet. Mainnet deployment would require:
   - Security audit
   - Gas optimization
   - Additional testing

8. **No Image Storage** - NFT URLs are stored as strings. No integration with IPFS or decentralized storage.

9. **Basic Error Handling** - Production would need more comprehensive error handling and validation.

10. **No Transaction Signing** - Backend creates unsigned transactions. Clients must sign with their wallets (this is actually a feature for security, but means frontend integration is required).

## Project Structure

```
nftmarket/
├── sources/
│   └── nftmarket.move          # Smart contract
├── tests/
│   └── nftmarket_tests.move    # Contract tests
├── backend/
│   ├── src/
│   │   ├── config/             # Sui client configuration
│   │   ├── prisma/             # Database service
│   │   ├── indexer/            # Event indexer
│   │   └── nft/                # NFT API module
│   ├── prisma/
│   │   └── schema.prisma       # Database schema
│   └── package.json
├── Move.toml                   # Move package config
├── README.md                   # This file
└── architecture.md             # Architecture diagram
```

## Troubleshooting

**"Package ID not set" error:**
- Make sure you've deployed the contract and updated `PACKAGE_ID` in `.env`

**Database connection errors:**
- Verify PostgreSQL is running
- Check `DATABASE_URL` in `.env`
- Run `npx prisma migrate dev`

**No events being indexed:**
- Verify `PACKAGE_ID` matches your deployed contract
- Check backend logs for errors
- Ensure contract has been deployed to testnet

**Gas errors when publishing:**
- Ensure you have testnet SUI tokens
- Try increasing `--gas-budget`

## Contributing

This is a 48-hour hackathon project. Contributions welcome!

## License

MIT
