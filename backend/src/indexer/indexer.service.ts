import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { getSuiClient, suiConfig } from '../config/sui.config';
import type {
    SuiEvent,
    NFTMintedEvent,
    NFTListedEvent,
    NFTSoldEvent,
    NFTTransferredEvent,
    NFTDelistedEvent,
} from '../types';

@Injectable()
export class IndexerService implements OnModuleInit {
    private readonly logger = new Logger(IndexerService.name);
    private isIndexing = false;
    private lastCheckpoint = 0;

    constructor(private prisma: PrismaService) { }

    onModuleInit() {
        this.startIndexing();
    }

    private async startIndexing() {
        const pollingInterval = parseInt(process.env.POLLING_INTERVAL_MS || '5000');
        const startCheckpoint = parseInt(process.env.START_FROM_CHECKPOINT || '0');
        this.lastCheckpoint = startCheckpoint;

        this.logger.log(`Starting event indexer with ${pollingInterval}ms polling interval`);
        this.logger.log(`Package ID: ${suiConfig.packageId}`);

        setInterval(() => {
            this.indexEvents();
        }, pollingInterval);

        // Run immediately on startup
        this.indexEvents();
    }

    private async indexEvents() {
        if (this.isIndexing) {
            this.logger.debug('Already indexing, skipping this interval');
            return;
        }

        this.isIndexing = true;

        try {
            const client = getSuiClient();
            const packageId = suiConfig.packageId;

            if (packageId === '0x0') {
                this.logger.warn('Package ID not set. Please deploy contract and update .env');
                this.isIndexing = false;
                return;
            }

            // Query events for NFTMinted
            await this.queryAndProcessEvents(client, `${packageId}::nftmarket::NFTMinted`);

            // Query events for NFTListed
            await this.queryAndProcessEvents(client, `${packageId}::nftmarket::NFTListed`);

            // Query events for NFTSold
            await this.queryAndProcessEvents(client, `${packageId}::nftmarket::NFTSold`);

            // Query events for NFTTransferred
            await this.queryAndProcessEvents(client, `${packageId}::nftmarket::NFTTransferred`);

            // Query events for NFTDelisted
            await this.queryAndProcessEvents(client, `${packageId}::nftmarket::NFTDelisted`);

        } catch (error) {
            this.logger.error(`Error indexing events: ${error.message}`);
        } finally {
            this.isIndexing = false;
        }
    }

    private async queryAndProcessEvents(client: any, eventType: string) {
        try {
            const events = await client.queryEvents({
                query: { MoveEventType: eventType },
                limit: 50,
                order: 'ascending',
            });

            this.logger.log(`Found ${events.data.length} ${eventType.split('::').pop()} events`);

            for (const event of events.data) {
                await this.processEvent(event, eventType);
            }
        } catch (error) {
            this.logger.error(`Error querying ${eventType}: ${error.message}`);
        }
    }

    private async processEvent(event: SuiEvent, eventType: string): Promise<void> {
        const txHash = event.id.txDigest;
        const eventId = `${txHash}-${event.id.eventSeq}`;

        // Check if event already processed
        const existing = await this.prisma.event.findUnique({
            where: { id: eventId },
        });

        if (existing) {
            return; // Already processed
        }

        // Store raw event
        await this.prisma.event.create({
            data: {
                id: eventId,
                eventType: eventType.split('::').pop(),
                transactionHash: txHash,
                blockNumber: event.checkpoint || '0',
                timestamp: new Date(parseInt(event.timestampMs)),
                data: event.parsedJson,
                processed: true,
            },
        });

        // Process specific event types
        const eventName = eventType.split('::').pop();
        const data = event.parsedJson as any; // Type assertion from blockchain data

        switch (eventName) {
            case 'NFTMinted':
                await this.handleNFTMinted(data as NFTMintedEvent);
                break;
            case 'NFTListed':
                await this.handleNFTListed(data as NFTListedEvent);
                break;
            case 'NFTSold':
                await this.handleNFTSold(data as NFTSoldEvent);
                break;
            case 'NFTTransferred':
                await this.handleNFTTransferred(data as NFTTransferredEvent);
                break;
            case 'NFTDelisted':
                await this.handleNFTDelisted(data as NFTDelistedEvent);
                break;
        }

        this.logger.log(`Processed ${eventName} event: ${eventId}`);
    }

    private async handleNFTMinted(data: NFTMintedEvent): Promise<void> {
        await this.prisma.nFT.upsert({
            where: { id: data.nft_id },
            create: {
                id: data.nft_id,
                name: data.name,
                description: '',
                url: '',
                creator: data.creator,
                owner: data.owner,
            },
            update: {
                owner: data.owner,
            },
        });
    }

    private async handleNFTListed(data: NFTListedEvent): Promise<void> {
        await this.prisma.listing.upsert({
            where: { id: data.listing_id },
            create: {
                id: data.listing_id,
                nftId: data.nft_id,
                price: data.price.toString(),
                seller: data.seller,
                active: true,
            },
            update: {
                active: true,
            },
        });
    }

    private async handleNFTSold(data: NFTSoldEvent): Promise<void> {
        // Find and deactivate listing
        const listings = await this.prisma.listing.findMany({
            where: {
                nftId: data.nft_id,
                active: true,
            },
        });

        for (const listing of listings) {
            await this.prisma.listing.update({
                where: { id: listing.id },
                data: {
                    active: false,
                    soldAt: new Date(),
                    buyer: data.buyer,
                },
            });
        }

        // Update NFT owner
        await this.prisma.nFT.update({
            where: { id: data.nft_id },
            data: { owner: data.buyer },
        });
    }

    private async handleNFTTransferred(data: NFTTransferredEvent): Promise<void> {
        await this.prisma.nFT.update({
            where: { id: data.nft_id },
            data: { owner: data.to },
        });
    }

    private async handleNFTDelisted(data: NFTDelistedEvent): Promise<void> {
        await this.prisma.listing.update({
            where: { id: data.listing_id },
            data: { active: false },
        });
    }
}
