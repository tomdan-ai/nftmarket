// ============================================================================
// NFT Marketplace Type Definitions
// ============================================================================

// ============================================================================
// Domain Models
// ============================================================================

/**
 * NFT entity representing a non-fungible token
 */
export interface NFT {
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

/**
 * Marketplace listing for an NFT
 */
export interface Listing {
    id: string;
    nftId: string;
    nft?: NFT;
    price: string; // Stored as string to handle large numbers
    seller: string;
    active: boolean;
    createdAt: Date;
    soldAt?: Date | null;
    buyer?: string | null;
}

/**
 * Blockchain event record
 */
export interface Event {
    id: string;
    eventType: string;
    transactionHash: string;
    blockNumber: string;
    timestamp: Date;
    data: Record<string, any>;
    processed: boolean;
    createdAt: Date;
}

// ============================================================================
// Data Transfer Objects (DTOs)
// ============================================================================

/**
 * DTO for creating a mint transaction
 */
export interface CreateMintDto {
    name: string;
    description: string;
    url: string;
    signerAddress: string;
}

/**
 * DTO for creating a buy transaction
 */
export interface BuyNFTDto {
    listingId: string;
    buyerAddress: string;
}

/**
 * DTO for querying listings
 */
export interface ListingsQueryDto {
    active?: boolean;
    page?: number;
    limit?: number;
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Paginated listing response
 */
export interface ListingsResponse {
    data: ListingWithNFT[];
    total: number;
    page: number;
    limit: number;
}

/**
 * Listing with embedded NFT data
 */
export interface ListingWithNFT {
    id: string;
    nft: {
        id: string;
        name: string;
        description: string;
        url: string;
        owner: string;
        creator: string;
    };
    price: string;
    seller: string;
    createdAt: Date;
}

/**
 * Transaction creation response
 */
export interface TransactionResponse {
    transactionBytes: string;
    message?: string;
}

/**
 * Mint transaction response
 */
export interface MintTransactionResponse extends TransactionResponse {
    message: string;
}

/**
 * Buy transaction response
 */
export interface BuyTransactionResponse extends TransactionResponse {
    nftId: string;
    price: string;
}

// ============================================================================
// Blockchain Event Types
// ============================================================================

/**
 * Base event structure from Sui blockchain
 */
export interface SuiEvent {
    id: {
        txDigest: string;
        eventSeq: string;
    };
    packageId: string;
    transactionModule: string;
    sender: string;
    type: string;
    parsedJson: Record<string, any>;
    bcs: string;
    timestampMs: string;
    checkpoint?: string;
}

/**
 * NFT Minted event data
 */
export interface NFTMintedEvent {
    nft_id: string;
    name: string;
    creator: string;
    owner: string;
}

/**
 * NFT Listed event data
 */
export interface NFTListedEvent {
    listing_id: string;
    nft_id: string;
    price: number | string;
    seller: string;
}

/**
 * NFT Sold event data
 */
export interface NFTSoldEvent {
    nft_id: string;
    seller: string;
    buyer: string;
    price: number | string;
}

/**
 * NFT Transferred event data
 */
export interface NFTTransferredEvent {
    nft_id: string;
    from: string;
    to: string;
}

/**
 * NFT Delisted event data
 */
export interface NFTDelistedEvent {
    listing_id: string;
    nft_id: string;
    seller: string;
}

/**
 * Union type for all event data
 */
export type EventData =
    | NFTMintedEvent
    | NFTListedEvent
    | NFTSoldEvent
    | NFTTransferredEvent
    | NFTDelistedEvent;

/**
 * Event type enumeration
 */
export enum EventType {
    NFTMinted = 'NFTMinted',
    NFTListed = 'NFTListed',
    NFTSold = 'NFTSold',
    NFTTransferred = 'NFTTransferred',
    NFTDelisted = 'NFTDelisted',
}

// ============================================================================
// Sui SDK Types
// ============================================================================

/**
 * Sui client configuration
 */
export interface SuiConfig {
    network: 'mainnet' | 'testnet' | 'devnet' | 'localnet';
    rpcUrl: string;
    packageId: string;
}

/**
 * Query events request parameters
 */
export interface QueryEventsParams {
    query: {
        MoveEventType: string;
    };
    limit?: number;
    order?: 'ascending' | 'descending';
    cursor?: string;
}

/**
 * Events query response
 */
export interface EventsQueryResponse {
    data: SuiEvent[];
    nextCursor: string | null;
    hasNextPage: boolean;
}

// ============================================================================
// Service Configuration Types
// ============================================================================

/**
 * Indexer service configuration
 */
export interface IndexerConfig {
    pollingIntervalMs: number;
    startFromCheckpoint: number;
    batchSize: number;
}

/**
 * Database configuration
 */
export interface DatabaseConfig {
    url: string;
}

/**
 * Application configuration
 */
export interface AppConfig {
    port: number;
    sui: SuiConfig;
    indexer: IndexerConfig;
    database: DatabaseConfig;
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Addresses are hex strings prefixed with 0x
 */
export type Address = string;

/**
 * Object IDs in Sui are hex strings
 */
export type ObjectId = string;

/**
 * Transaction digest
 */
export type TransactionDigest = string;

/**
 * Checkpoint number (block number)
 */
export type Checkpoint = string;

/**
 * Timestamp in milliseconds
 */
export type TimestampMs = string;

/**
 * Price in MIST (smallest SUI unit)
 */
export type PriceInMist = string;

/**
 * Pagination parameters
 */
export interface PaginationParams {
    page: number;
    limit: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages?: number;
}

// ============================================================================
// Error Types
// ============================================================================

/**
 * Custom application errors
 */
export interface AppError {
    code: string;
    message: string;
    details?: any;
}

/**
 * Event processing error
 */
export interface EventProcessingError extends AppError {
    eventId: string;
    eventType: string;
    transactionHash: string;
}

// ============================================================================
// Export all types as a namespace for organized imports
// ============================================================================

declare global {
    namespace NFTMarketplace {
        // Domain Models
        export type { NFT, Listing, Event };

        // DTOs
        export type { CreateMintDto, BuyNFTDto, ListingsQueryDto };

        // API Responses
        export type {
            ListingsResponse,
            ListingWithNFT,
            TransactionResponse,
            MintTransactionResponse,
            BuyTransactionResponse,
        };

        // Blockchain Events
        export type {
            SuiEvent,
            NFTMintedEvent,
            NFTListedEvent,
            NFTSoldEvent,
            NFTTransferredEvent,
            NFTDelistedEvent,
            EventData,
        };

        // Enums
        export { EventType };

        // Sui Types
        export type {
            SuiConfig,
            QueryEventsParams,
            EventsQueryResponse,
        };

        // Configuration
        export type {
            IndexerConfig,
            DatabaseConfig,
            AppConfig,
        };

        // Utilities
        export type {
            Address,
            ObjectId,
            TransactionDigest,
            Checkpoint,
            TimestampMs,
            PriceInMist,
            PaginationParams,
            PaginatedResponse,
        };

        // Errors
        export type { AppError, EventProcessingError };
    }
}

export { };
