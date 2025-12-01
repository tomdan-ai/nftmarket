/// Module: nftmarket
/// Simple NFT marketplace for minting, listing, and buying NFTs on Sui
module nftmarket::nftmarket {
    use sui::event;
    use std::string::{Self, String};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::balance::{Self, Balance};

    // ======== Error Codes ========
    const EInvalidPrice: u64 = 1;
    const EInsufficientPayment: u64 = 2;
    const ENotOwner: u64 = 3;
    const EListingNotActive: u64 = 4;

    // ======== Structs ========

    /// NFT object with metadata
    public struct NFT has key, store {
        id: UID,
        name: String,
        description: String,
        url: String,
        creator: address,
        owner: address,
    }

    /// Marketplace listing for an NFT
    public struct Listing has key, store {
        id: UID,
        nft_id: ID,
        price: u64,
        seller: address,
        nft: NFT,
    }

    /// Marketplace capability (for future admin functions)
    public struct MarketplaceCap has key {
        id: UID,
    }

    // ======== Events ========

    /// Emitted when a new NFT is minted
    public struct NFTMinted has copy, drop {
        nft_id: ID,
        name: String,
        creator: address,
        owner: address,
    }

    /// Emitted when an NFT is listed for sale
    public struct NFTListed has copy, drop {
        listing_id: ID,
        nft_id: ID,
        price: u64,
        seller: address,
    }

    /// Emitted when an NFT is sold
    public struct NFTSold has copy, drop {
        nft_id: ID,
        seller: address,
        buyer: address,
        price: u64,
    }

    /// Emitted when an NFT is transferred
    public struct NFTTransferred has copy, drop {
        nft_id: ID,
        from: address,
        to: address,
    }

    /// Emitted when an NFT is delisted
    public struct NFTDelisted has copy, drop {
        listing_id: ID,
        nft_id: ID,
        seller: address,
    }

    // ======== Initialization ========

    /// Initialize the marketplace (called once on publish)
    fun init(ctx: &mut TxContext) {
        let cap = MarketplaceCap {
            id: object::new(ctx),
        };
        transfer::transfer(cap, ctx.sender());
    }

    // ======== Public Functions ========

    /// Mint a new NFT
    public fun mint_nft(
        name: vector<u8>,
        description: vector<u8>,
        url: vector<u8>,
        ctx: &mut TxContext
    ): NFT {
        let sender = ctx.sender();
        let nft = NFT {
            id: object::new(ctx),
            name: string::utf8(name),
            description: string::utf8(description),
            url: string::utf8(url),
            creator: sender,
            owner: sender,
        };

        event::emit(NFTMinted {
            nft_id: object::id(&nft),
            name: nft.name,
            creator: sender,
            owner: sender,
        });

        nft
    }

    /// Mint and transfer NFT to sender
    public entry fun mint_and_transfer(
        name: vector<u8>,
        description: vector<u8>,
        url: vector<u8>,
        ctx: &mut TxContext
    ) {
        let nft = mint_nft(name, description, url, ctx);
        transfer::public_transfer(nft, ctx.sender());
    }

    /// List an NFT for sale
    public entry fun list_nft(
        nft: NFT,
        price: u64,
        ctx: &mut TxContext
    ) {
        assert!(price > 0, EInvalidPrice);
        
        let nft_id = object::id(&nft);
        let seller = ctx.sender();
        
        let listing = Listing {
            id: object::new(ctx),
            nft_id,
            price,
            seller,
            nft,
        };

        event::emit(NFTListed {
            listing_id: object::id(&listing),
            nft_id,
            price,
            seller,
        });

        transfer::share_object(listing);
    }

    /// Buy an NFT from a listing
    public entry fun buy_nft(
        listing: Listing,
        payment: Coin<SUI>,
        ctx: &mut TxContext
    ) {
        let Listing { id, nft_id: _, price, seller, mut nft } = listing;
        let buyer = ctx.sender();

        // Verify payment
        assert!(coin::value(&payment) >= price, EInsufficientPayment);

        // Update NFT owner
        nft.owner = buyer;

        // Transfer payment to seller
        transfer::public_transfer(payment, seller);

        // Emit sold event
        event::emit(NFTSold {
            nft_id: object::id(&nft),
            seller,
            buyer,
            price,
        });

        // Transfer NFT to buyer
        transfer::public_transfer(nft, buyer);

        // Delete listing
        object::delete(id);
    }

    /// Delist an NFT (remove from sale and return to owner)
    #[allow(lint(public_entry))]
    public entry fun delist_nft(
        listing: Listing,
        ctx: &mut TxContext
    ) {
        let sender = ctx.sender();
        assert!(listing.seller == sender, ENotOwner);

        let listing_id = object::id(&listing);
        let Listing { id, nft_id, price: _, seller, nft } = listing;

        event::emit(NFTDelisted {
            listing_id,
            nft_id,
            seller,
        });

        transfer::public_transfer(nft, sender);
        object::delete(id);
    }

    /// Transfer NFT to another address
    #[allow(lint(public_entry))]
    public entry fun transfer_nft(
        mut nft: NFT,
        recipient: address,
        ctx: &mut TxContext
    ) {
        let sender = ctx.sender();
        assert!(nft.owner == sender, ENotOwner);

        let nft_id = object::id(&nft);
        
        event::emit(NFTTransferred {
            nft_id,
            from: sender,
            to: recipient,
        });

        // Update owner before transfer
        nft.owner = recipient;
        transfer::public_transfer(nft, recipient);
    }

    /// Update NFT metadata (only owner can update)
    #[allow(lint(public_entry))]
    public entry fun update_nft_metadata(
        nft: &mut NFT,
        name: vector<u8>,
        description: vector<u8>,
        url: vector<u8>,
        ctx: &mut TxContext
    ) {
        assert!(nft.owner == ctx.sender(), ENotOwner);
        
        nft.name = string::utf8(name);
        nft.description = string::utf8(description);
        nft.url = string::utf8(url);
    }

    // ======== View Functions ========

    /// Get NFT name
    public fun nft_name(nft: &NFT): String {
        nft.name
    }

    /// Get NFT description
    public fun nft_description(nft: &NFT): String {
        nft.description
    }

    /// Get NFT URL
    public fun nft_url(nft: &NFT): String {
        nft.url
    }

    /// Get NFT creator
    public fun nft_creator(nft: &NFT): address {
        nft.creator
    }

    /// Get NFT owner
    public fun nft_owner(nft: &NFT): address {
        nft.owner
    }

    /// Get listing price
    public fun listing_price(listing: &Listing): u64 {
        listing.price
    }

    /// Get listing seller
    public fun listing_seller(listing: &Listing): address {
        listing.seller
    }

    /// Get listing NFT ID
    public fun listing_nft_id(listing: &Listing): ID {
        listing.nft_id
    }
}
