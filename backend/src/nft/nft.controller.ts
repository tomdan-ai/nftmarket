import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { NftService } from './nft.service';
import type { CreateMintDto, BuyNFTDto, ListingsQueryDto } from '../types';
import { CreateListingDto, BuyNFTDtoClass, ListingsQueryDtoClass } from './dto/nft.dto';

@Controller()
export class NftController {
    constructor(private readonly nftService: NftService) { }

    @Get('listings')
    async getListings(@Query() query: ListingsQueryDto) {
        const active = query.active !== undefined
            ? (typeof query.active === 'string' ? query.active === 'true' : Boolean(query.active))
            : true;
        const page = query.page ? parseInt(query.page.toString()) : 1;
        const limit = query.limit ? parseInt(query.limit.toString()) : 10;

        return this.nftService.getListings({ active, page, limit });
    }

    @Post('mint')
    async mintNFT(@Body() dto: CreateListingDto) {
        return this.nftService.createMintTransaction(dto);
    }

    @Post('buy')
    async buyNFT(@Body() dto: BuyNFTDto) {
        return this.nftService.createBuyTransaction(dto);
    }

    @Get('nfts/:id')
    async getNFT(@Param('id') id: string) {
        return this.nftService.getNFT(id);
    }

    @Get('nfts/owner/:address')
    async getNFTsByOwner(@Param('address') address: string) {
        return this.nftService.getNFTsByOwner(address);
    }

    @Get('events')
    async getEvents(@Query('limit') limit?: number) {
        return this.nftService.getEvents(limit ? parseInt(limit.toString()) : 50);
    }
}
