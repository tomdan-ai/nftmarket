# NFT Marketplace Architecture

This document describes the architecture of the Sui NFT Marketplace dApp.

## System Overview

The NFT marketplace consists of three main layers:

1. **Smart Contract Layer** - Sui blockchain Move contracts
2. **Backend Service Layer** - Event indexer and REST API
3. **Client Layer** - User wallets and dApp frontends (not implemented)

## Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer (Not Implemented)"
        A[Web3 Wallet<br/>Sui Wallet, Ethos, etc.]
        B[dApp Frontend<br/>React/Next.js]
    end
    
    subgraph "Sui Blockchain - Testnet"
        C[NFT Marketplace<br/>Move Contract]
        D[Event Emission<br/>NFTMinted, NFTListed<br/>NFTSold, NFTTransferred]
    end
    
    subgraph "Backend Service - Nest.js"
        E[Event Indexer<br/>Polling Service]
        F[REST API<br/>Express Endpoints]
        G[Sui Client<br/>@mysten/sui.js]
    end
    
    subgraph "Data Layer"
        H[(PostgreSQL<br/>NFTs, Listings, Events)]
    end
    
    B -->|1. Request Transaction| F
    F -->|2. Build Unsigned TX| G
    G -->|3. Return TX Bytes| F
    F -->|4. TX to Sign| B
    B -->|5. User Signs| A
    A -->|6. Submit Signed TX| C
    C -->|7. Execute & Emit Events| D
    D -->|8. Poll Every 5s| E
    E -->|9. Parse & Store| H
    B -->|10. Query Data| F
    F -->|11. Read| H
    F -->|12. Return JSON| B
    
    style C fill:#4EA8DE
    style E fill:#5FB3B3
    style F fill:#5FB3B3
    style H fill:#FAC863
    style A fill:#C594C5
    style B fill:#C594C5
```

## Data Flow

### Minting Flow

1. **Client** sends mint request to backend API: `POST /mint`
   ```json
   {
     "name": "Cool NFT",
     "description": "My NFT",
     "url": "https://...",
     "signerAddress": "0x..."
   }
   ```

2. **Backend** creates unsigned transaction using Sui SDK

3. **Client** receives transaction bytes and signs with wallet

4. **Wallet** submits signed transaction to Sui blockchain

5. **Smart Contract** executes `mint_and_transfer()` function

6. **Contract** emits `NFTMinted` event with metadata

7. **Indexer** polls blockchain and detects new event

8. **Indexer** stores NFT in database

### Listing Flow

1. **User** calls `list_nft()` directly via wallet/CLI with NFT object and price

2. **Contract** creates shared `Listing` object

3. **Contract** emits `NFTListed` event

4. **Indexer** catches event and creates listing in database

5. **Clients** can query `GET /listings` to see available NFTs

### Purchase Flow

1. **Client** requests buy transaction: `POST /buy`
   ```json
   {
     "listingId": "0x...",
     "buyerAddress": "0x..."
   }
   ```

2. **Backend** queries listing from database to get price

3. **Backend** creates transaction with:
   - Split coin for payment
   - Call `buy_nft()` with listing and payment

4. **Client** signs and submits transaction

5. **Contract** executes:
   - Verifies payment amount
   - Transfers NFT to buyer
   - Transfers payment to seller
   - Emits `NFTSold` event

6. **Indexer** processes event:
   - Deactivates listing
   - Updates NFT owner in database

## Component Details

### Move Smart Contract (`nftmarket::nftmarket`)

**Location:** `sources/nftmarket.move`

**Structs:**
- `NFT` - Has `key, store` abilities, contains metadata
- `Listing` - Has `key, store`, wraps NFT with price
- `MarketplaceCap` - Admin capability

**Functions:**
- `mint_nft()` - Creates NFT, returns object
- `mint_and_transfer()` - Mints and transfers to sender
- `list_nft()` - Creates shared listing object
- `buy_nft()` - Purchases NFT, transfers ownership
- `delist_nft()` - Removes listing, returns NFT
- `transfer_nft()` - Direct P2P transfer
- `update_nft_metadata()` - Owner can update fields

**Events:**
- `NFTMinted(nft_id, name, creator, owner)`
- `NFTListed(listing_id, nft_id, price, seller)`
- `NFTSold(nft_id, seller, buyer, price)`
- `NFTTransferred(nft_id, from, to)`
- `NFTDelisted(listing_id, nft_id, seller)`

### Backend Services

**Event Indexer Service** (`IndexerService`)
- Polls Sui RPC every 5 seconds (configurable)
- Queries events by MoveEventType
- Processes events in order
- Updates database state
- Prevents duplicate processing

**NFT Service** (`NftService`)
- Business logic for NFT operations
- Transaction building with Sui SDK
- Database queries via Prisma
- Returns unsigned transactions to clients

**API Controller** (`NftController`)
- REST endpoints
- Request validation
- Response formatting

### Database Schema

**NFT Table:**
- `id` (PK) - Object ID from blockchain
- `name`, `description`, `url` - Metadata
- `creator` - Original minter address
- `owner` - Current owner address
- Indexes on `owner` and `creator`

**Listing Table:**
- `id` (PK) - Listing object ID
- `nftId` (FK) - References NFT
- `price` - String (handles big numbers)
- `seller` - Address
- `active` - Boolean flag
- `soldAt`, `buyer` - Nullable sale data
- Indexes on `active`, `seller`, `nftId`

**Event Table:**
- `id` (PK, UUID) - Unique event identifier
- `eventType` - Event name (e.g., "NFTMinted")
- `transactionHash` - TX digest
- `blockNumber` - Checkpoint number
- `timestamp` - Event timestamp
- `data` - JSON of event fields
- `processed` - Boolean flag
- Indexes on `eventType`, `processed`, `transactionHash`

## Security Considerations

1. **No Private Keys in Backend** - Backend never handles private keys. Users sign with their own wallets.

2. **Transaction Verification** - Contract validates all inputs (price > 0, sufficient payment, ownership)

3. **Event-Driven Updates** - Database reflects blockchain state via events, not direct writes

4. **Idempotent Event Processing** - Events are processed once based on unique ID

## Scalability Considerations

**Current Limitations:**
- Polling-based indexing (5s delay)
- Single-threaded event processing
- No pagination on event queries

**Potential Improvements:**
- WebSocket subscriptions for real-time events
- Parallel event processing with queues
- Caching layer (Redis) for frequently accessed data
- GraphQL API for flexible queries
- Microservices architecture for larger scale

## Deployment

### Testnet Deployment

1. Deploy Move contract to Sui testnet
2. Set up PostgreSQL database
3. Configure backend with package ID
4. Run database migrations
5. Start backend service
6. Indexer begins syncing automatically

### Production Considerations

- Use managed database (AWS RDS, etc.)
- Implement health checks and monitoring
- Add rate limiting and authentication
- Use process manager (PM2) or container (Docker)
- Set up reverse proxy (nginx)
- Enable HTTPS
- Audit smart contracts
- Optimize gas costs

## Technology Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Smart Contract | Sui Move | NFT marketplace logic |
| Backend Framework | Nest.js | REST API and services |
| Database | PostgreSQL | Persistent storage |
| ORM | Prisma | Database access |
| Blockchain SDK | @mysten/sui.js | Sui interaction |
| Language | TypeScript | Type-safe development |

## Future Enhancements

1. **Real-time Updates** - WebSocket subscriptions
2. **Auction System** - Time-based bidding
3. **Royalties** - Creator fees on sales
4. **Collections** - Group related NFTs
5. **Metadata Validation** - IPFS integration
6. **Search & Filters** - Advanced querying
7. **Analytics** - Trading volume, price history
8. **Notifications** - Event alerts for users
9. **Bulk Operations** - Mint/transfer multiple NFTs
10. **Admin Dashboard** - Marketplace management

## Conclusion

This architecture provides a solid foundation for an NFT marketplace on Sui. The separation of concerns (contract, indexer, API) allows each component to scale independently. The event-driven design ensures data consistency between blockchain and database states.
