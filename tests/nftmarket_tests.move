#[test_only]
module nftmarket::nftmarket_tests {
    use nftmarket::nftmarket::{Self, NFT, Listing};
    use sui::test_scenario::{Self as ts};
    use sui::coin;
    use sui::sui::SUI;

    // Test constants
    const NFT_NAME: vector<u8> = b"Test NFT";
    const NFT_DESC: vector<u8> = b"A test NFT for the marketplace";
    const NFT_URL: vector<u8> = b"https://example.com/nft.png";
    const LISTING_PRICE: u64 = 1000000000; // 1 SUI

    // ======== Tests ========

    #[test]
    fun test_mint_nft() {
        let seller = @0x1;
        let mut scenario = ts::begin(seller);
        
        // Mint NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        // Verify NFT was created and transferred
        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            
            assert!(nftmarket::nft_name(&nft) == std::string::utf8(NFT_NAME));
            assert!(nftmarket::nft_description(&nft) == std::string::utf8(NFT_DESC));
            assert!(nftmarket::nft_url(&nft) == std::string::utf8(NFT_URL));
            assert!(nftmarket::nft_creator(&nft) == seller);
            assert!(nftmarket::nft_owner(&nft) == seller);
            
            ts::return_to_sender(&scenario, nft);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_list_nft() {
        let seller = @0x1;
        let mut scenario = ts::begin(seller);
        
        // Mint NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        // List NFT for sale
        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, LISTING_PRICE, ts::ctx(&mut scenario));
        };

        // Verify listing was created
        ts::next_tx(&mut scenario, seller);
        {
            let listing = ts::take_shared<Listing>(&scenario);
            
            assert!(nftmarket::listing_price(&listing) == LISTING_PRICE);
            assert!(nftmarket::listing_seller(&listing) == seller);
            
            ts::return_shared(listing);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_buy_nft() {
        let seller = @0x1;
        let buyer = @0x2;
        let mut scenario = ts::begin(seller);
        
        // Mint and list NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, LISTING_PRICE, ts::ctx(&mut scenario));
        };

        // Buy NFT as BUYER
        ts::next_tx(&mut scenario, buyer);
        {
            let listing = ts::take_shared<Listing>(&scenario);
            let payment = coin::mint_for_testing<SUI>(LISTING_PRICE, ts::ctx(&mut scenario));
            
            nftmarket::buy_nft(listing, payment, ts::ctx(&mut scenario));
        };

        // Verify NFT was transferred to buyer
        ts::next_tx(&mut scenario, buyer);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            assert!(nftmarket::nft_owner(&nft) == buyer);
            ts::return_to_sender(&scenario, nft);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_delist_nft() {
        let seller = @0x1;
        let mut scenario = ts::begin(seller);
        
        // Mint and list NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, LISTING_PRICE, ts::ctx(&mut scenario));
        };

        // Delist NFT
        ts::next_tx(&mut scenario, seller);
        {
            let listing = ts::take_shared<Listing>(&scenario);
            nftmarket::delist_nft(listing, ts::ctx(&mut scenario));
        };

        // Verify NFT returned to seller
        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            assert!(nftmarket::nft_owner(&nft) == seller);
            ts::return_to_sender(&scenario, nft);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_transfer_nft() {
        let seller = @0x1;
        let buyer = @0x2;
        let mut scenario = ts::begin(seller);
        
        // Mint NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        // Transfer NFT to BUYER
        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::transfer_nft(nft, buyer, ts::ctx(&mut scenario));
        };

        // Verify NFT transferred to buyer
        ts::next_tx(&mut scenario, buyer);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            assert!(nftmarket::nft_owner(&nft) == buyer);
            ts::return_to_sender(&scenario, nft);
        };

        ts::end(scenario);
    }

    #[test]
    fun test_update_nft_metadata() {
        let seller = @0x1;
        let mut scenario = ts::begin(seller);
        let new_name = b"Updated NFT";
        let new_desc = b"Updated description";
        let new_url = b"https://example.com/updated.png";
        
        // Mint NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        // Update metadata
        ts::next_tx(&mut scenario, seller);
        {
            let mut nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::update_nft_metadata(
                &mut nft,
                new_name,
                new_desc,
                new_url,
                ts::ctx(&mut scenario)
            );
            
            assert!(nftmarket::nft_name(&nft) == std::string::utf8(new_name));
            assert!(nftmarket::nft_description(&nft) == std::string::utf8(new_desc));
            assert!(nftmarket::nft_url(&nft) == std::string::utf8(new_url));
            
            ts::return_to_sender(&scenario, nft);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 1)]  // EInvalidPrice
    fun test_list_nft_with_zero_price() {
        let seller = @0x1;
        let mut scenario = ts::begin(seller);
        
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, 0, ts::ctx(&mut scenario)); // Should fail
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 2)]  // EInsufficientPayment
    fun test_buy_nft_with_insufficient_payment() {
        let seller = @0x1;
        let buyer = @0x2;
        let mut scenario = ts::begin(seller);
        
        // Mint and list NFT
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, LISTING_PRICE, ts::ctx(&mut scenario));
        };

        // Try to buy with insufficient payment
        ts::next_tx(&mut scenario, buyer);
        {
            let listing = ts::take_shared<Listing>(&scenario);
            let payment = coin::mint_for_testing<SUI>(LISTING_PRICE - 1, ts::ctx(&mut scenario)); // Insufficient
            
            nftmarket::buy_nft(listing, payment, ts::ctx(&mut scenario)); // Should fail
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = 3)]  // ENotOwner
    fun test_delist_nft_not_owner() {
        let seller = @0x1;
        let buyer = @0x2;
        let mut scenario = ts::begin(seller);
        
        // Mint and list NFT as SELLER
        {
            nftmarket::mint_and_transfer(
                NFT_NAME,
                NFT_DESC,
                NFT_URL,
                ts::ctx(&mut scenario)
            );
        };

        ts::next_tx(&mut scenario, seller);
        {
            let nft = ts::take_from_sender<NFT>(&scenario);
            nftmarket::list_nft(nft, LISTING_PRICE, ts::ctx(&mut scenario));
        };

        // Try to delist as BUYER (not the seller)
        ts::next_tx(&mut scenario, buyer);
        {
            let listing = ts::take_shared<Listing>(&scenario);
            nftmarket::delist_nft(listing, ts::ctx(&mut scenario)); // Should fail
        };

        ts::end(scenario);
    }
}
