import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { getSuiClient, suiConfig } from '../config/sui.config';
import type {
    CreateMintDto,
    BuyNFTDto,
    ListingsQueryDto,
    ListingsResponse,
    MintTransactionResponse,
    BuyTransactionResponse,
} from '../types';
import { CreateListingDto, BuyNFTDtoClass, ListingsQueryDtoClass } from './dto/nft.dto';

@Injectable()
export class NftService {
    constructor(private prisma: PrismaService) { }

    async getListings(query: ListingsQueryDto): Promise<ListingsResponse> {
        const { active = true, page = 1, limit = 10 } = query;
        const skip = (page - 1) * limit;

        const [listings, total] = await Promise.all([
            this.prisma.listing.findMany({
                where: { active },
                include: { nft: true },
                skip,
                take: limit,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.listing.count({ where: { active } }),
        ]);

        return {
            data: listings.map((listing) => ({
                id: listing.id,
                nft: {
                    id: listing.nft.id,
                    name: listing.nft.name,
                    description: listing.nft.description,
                    url: listing.nft.url,
                    owner: listing.nft.owner,
                    creator: listing.nft.creator,
                },
                price: listing.price,
                seller: listing.seller,
                createdAt: listing.createdAt,
            })),
            total,
            page,
            limit,
        };
    }

    async getNFT(id: string) {
        const nft = await this.prisma.nFT.findUnique({
            where: { id },
            include: { listings: true },
        });

        if (!nft) {
            throw new NotFoundException(`NFT with ID ${id} not found`);
        }

        return nft;
    }

    async getNFTsByOwner(owner: string) {
        return this.prisma.nFT.findMany({
            where: { owner },
            include: { listings: { where: { active: true } } },
        });
    }

    async getEvents(limit: number = 50) {
        return this.prisma.event.findMany({
            take: limit,
            orderBy: { timestamp: 'desc' },
        });
    }

    async createMintTransaction(dto: CreateMintDto): Promise<MintTransactionResponse> {
        const { name, description, url, signerAddress } = dto;
        const packageId = suiConfig.packageId;

        if (packageId === '0x0') {
            throw new Error('Package ID not configured. Please deploy contract first.');
        }

        const tx = new TransactionBlock();

        tx.moveCall({
            target: `${packageId}::nftmarket::mint_and_transfer`,
            arguments: [
                tx.pure.string(name),
                tx.pure.string(description),
                tx.pure.string(url),
            ],
        });

        const client = getSuiClient();
        const txBytes = await tx.build({ client });

        return {
            transactionBytes: Buffer.from(txBytes).toString('base64'),
            message: 'Sign and submit this transaction with your Sui wallet',
        };
    }

    async createBuyTransaction(dto: BuyNFTDto): Promise<BuyTransactionResponse> {
        const { listingId, buyerAddress } = dto;

        const listing = await this.prisma.listing.findUnique({
            where: { id: listingId },
            include: { nft: true },
        });

        if (!listing || !listing.active) {
            throw new NotFoundException('Listing not found or no longer active');
        }

        const packageId = suiConfig.packageId;
        const tx = new TransactionBlock();

        // Split coin for payment
        const price = BigInt(listing.price);
        const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(price)]);

        // Call buy_nft function
        tx.moveCall({
            target: `${packageId}::nftmarket::buy_nft`,
            arguments: [
                tx.object(listingId),
                coin,
            ],
        });

        const client = getSuiClient();
        const txBytes = await tx.build({ client });

        return {
            transactionBytes: Buffer.from(txBytes).toString('base64'),
            nftId: listing.nft.id,
            price: listing.price,
        };
    }
}
