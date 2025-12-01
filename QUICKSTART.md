# Quick Start Guide

## Prerequisites

Before you begin, ensure you have:

- Sui CLI installed and configured for testnet
- Node.js v18+ installed
- PostgreSQL installed and running
- Testnet SUI tokens in your wallet

## Step 1: Deploy Smart Contract

```bash
# Build the contract
sui move build

# Publish to testnet
sui client publish --gas-budget 100000000

# Save the Package ID from the output!
# Example: PackageID: 0xabcd1234...
```

## Step 2: Setup Database

```bash
# Install PostgreSQL if not already installed
# Create a database named 'nftmarket'
createdb nftmarket

# Or using psql:
psql -U postgres
CREATE DATABASE nftmarket;
\q
```

## Step 3: Configure Backend

```bash
cd backend

# Install dependencies (wait for completion)
npm install

# Copy environment template
cp .env.example .env

# Edit .env file with your values:
# - DATABASE_URL: Your PostgreSQL connection string
# - PACKAGE_ID: The Package ID from Step 1
nano .env  # or use your preferred editor
```

Your `.env` should look like:
```
DATABASE_URL="postgresql://postgres:password@localhost:5432/nftmarket"
PACKAGE_ID=0xYOUR_PACKAGE_ID_FROM_STEP_1
SUI_NETWORK=testnet
SUI_RPC_URL=https://fullnode.testnet.sui.io:443
PORT=3000
POLLING_INTERVAL_MS=5000
```

## Step 4: Setup Database Schema

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init
```

## Step 5: Start Backend

```bash
# Development mode with auto-reload
npm run start:dev

# Or production mode
npm run build
npm run start:prod
```

You should see:
```
🚀 NFT Marketplace API running on http://localhost:3000
📊 Endpoints:
   GET  /listings - Get active listings
   POST /mint - Create mint transaction
   POST /buy - Create buy transaction
   ...
```

## Step 6: Test the API

```bash
# Get listings (should be empty initially)
curl http://localhost:3000/listings

# Check events (should start showing blockchain activity)
curl http://localhost:3000/events
```

## Next Steps

1. **Mint an NFT** using Sui CLI or wallet
2. **List it for sale** using the contract
3. **Watch the indexer** pick up events
4. **Query via API** to see your listing

See [README.md](../README.md) for full API documentation and usage examples.

## Troubleshooting

**"Package ID not set" warning:**
- Update `PACKAGE_ID` in `.env` with your deployed contract address

**Database connection error:**
- Check PostgreSQL is running: `pg_isready`
- Verify `DATABASE_URL` is correct
- Ensure database exists: `psql -l`

**No events being indexed:**
- Verify `PACKAGE_ID` matches your deployment
- Check contract is deployed: `sui client object <PACKAGE_ID>`
- Review backend logs for errors

**Port already in use:**
- Change `PORT` in `.env` to another port (e.g., 3001)
- Or stop the process using port 3000

## Useful Commands

```bash
# View Prisma schema
npx prisma studio  # Opens GUI at http://localhost:5555

# Reset database
npx prisma migrate reset

# View logs in real-time
npm run start:dev  # Shows indexer activity

# Check Sui wallet balance
sui client gas

# View deployed objects
sui client objects
```
