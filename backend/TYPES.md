# TypeScript Type System Documentation

## Overview

All TypeScript types for the NFT Marketplace backend are centralized in `src/types.d.ts`. This provides:

- **Type safety** across the entire application
- **IntelliSense** support in IDEs
- **Documentation** through type definitions
- **Consistency** in data structures

## Type Categories

### 1. Domain Models

Core entities matching database schema:

```typescript
interface NFT {
    id: string;
    name: string;
    description: string;
    url: string;
    creator: string;
    owner: string;
    createdAt: Date;
    updatedAt: Date;
    listings?: Listing[];
}
```

### 2. Data Transfer Objects (DTOs)

Request/response shapes for API endpoints:

```typescript
interface CreateMintDto {
    name: string;
    description: string;
    url: string;
    signerAddress: string;
}
```

### 3. API Response Types

Structured response formats:

```typescript
interface ListingsResponse {
    data: ListingWithNFT[];
    total: number;
    page: number;
    limit: number;
}
```

### 4. Blockchain Event Types

Sui blockchain event structures:

```typescript
interface NFTMintedEvent {
    nft_id: string;
    name: string;
    creator: string;
    owner: string;
}
```

### 5. Utility Types

Common type aliases:

```typescript
type Address = string;      // Sui address (0x...)
type ObjectId = string;     // Object ID
type PriceInMist = string;  // Price in smallest unit
```

## Usage Examples

### In Services

```typescript
import type { CreateMintDto, MintTransactionResponse } from '../types';

async createMintTransaction(dto: CreateMintDto): Promise<MintTransactionResponse> {
    // Implementation
}
```

### In Controllers

```typescript
import type { ListingsQueryDto } from '../types';

@Get('listings')
async getListings(@Query() query: ListingsQueryDto) {
    // Implementation
}
```

### In Event Indexer

```typescript
import type { SuiEvent, NFTMintedEvent } from '../types';

private async handleNFTMinted(data: NFTMintedEvent): Promise<void> {
    // Type-safe event processing
}
```

## Global Namespace

Types are also available through a global namespace:

```typescript
// Access types via namespace
const nft: NFTMarketplace.NFT = {...};
const listing: NFTMarketplace.Listing = {...};
```

## Type Safety Benefits

1. **Compile-time checks** - Catch errors before runtime
2. **Autocomplete** - IDE suggestions for properties
3. **Refactoring safety** - Rename/change types confidently
4. **Documentation** - Types serve as inline docs
5. **API contracts** - Clear interface definitions

## File Structure

```
src/
├── types.d.ts              # Main type definitions
├── types/
│   └── index.ts            # Re-export for imports
├── nft/
│   └── dto/
│       └── nft.dto.ts      # DTO classes implementing types
└── indexer/
    └── indexer.service.ts  # Uses event types
```

## Best Practices

1. **Import types with `type` keyword:**
   ```typescript
   import type { NFT, Listing } from '../types';
   ```

2. **Use explicit return types:**
   ```typescript
   async getListings(): Promise<ListingsResponse> { }
   ```

3. **Type assertions for blockchain data:**
   ```typescript
   const data = event.parsedJson as NFTMintedEvent;
   ```

4. **Implement interfaces in DTOs:**
   ```typescript
   export class CreateListingDto implements CreateMintDto { }
   ```

## Type Extensions

To add new types:

1. Define in `src/types.d.ts`
2. Add to global namespace if needed
3. Update consuming code
4. Types are automatically available

## Related Files

- [types.d.ts](file:///home/kingtom/Documents/blockchain/nftmarket/backend/src/types.d.ts) - Main type definitions
- [nft.dto.ts](file:///home/kingtom/Documents/blockchain/nftmarket/backend/src/nft/dto/nft.dto.ts) - DTO implementations
- [nft.service.ts](file:///home/kingtom/Documents/blockchain/nftmarket/backend/src/nft/nft.service.ts) - Service with typed methods
- [indexer.service.ts](file:///home/kingtom/Documents/blockchain/nftmarket/backend/src/indexer/indexer.service.ts) - Event processing with types
