import type { CreateMintDto, BuyNFTDto, ListingsQueryDto } from '../types';

/**
 * DTO for creating a mint transaction
 */
export class CreateListingDto implements CreateMintDto {
    readonly name: string;
    readonly description: string;
    readonly url: string;
    readonly signerAddress: string;
}

/**
 * DTO for purchasing an NFT
 */
export class BuyNFTDtoClass implements BuyNFTDto {
    readonly listingId: string;
    readonly buyerAddress: string;
}

/**
 * DTO for querying listings with pagination
 */
export class ListingsQueryDtoClass implements ListingsQueryDto {
    readonly active?: boolean = true;
    readonly page?: number = 1;
    readonly limit?: number = 10;
}

// Re-export the types for convenience
export type { CreateMintDto, BuyNFTDto, ListingsQueryDto };
