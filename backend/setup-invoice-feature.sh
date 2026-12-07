#!/bin/bash

# Invoice Feature Setup Script
# This script sets up the invoice management feature for the SMS backend

echo "=========================================="
echo "Invoice Feature Setup"
echo "=========================================="
echo ""

# Check if we're in the backend directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the backend directory."
    exit 1
fi

echo "✅ Found backend directory"
echo ""

# Step 1: Generate Prisma Client
echo "📦 Generating Prisma Client..."
npm run db:generate
if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma Client"
    exit 1
fi
echo "✅ Prisma Client generated"
echo ""

# Step 2: Run migrations
echo "🗄️  Running database migrations..."
npm run db:deploy
if [ $? -ne 0 ]; then
    echo "❌ Failed to run migrations"
    exit 1
fi
echo "✅ Migrations applied successfully"
echo ""

# Step 3: Check migration status
echo "📊 Checking migration status..."
npm run db:status
echo ""

echo "=========================================="
echo "✅ Invoice Feature Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Restart your backend server"
echo "2. Log in as an Accountant user"
echo "3. Navigate to Invoice Management"
echo "4. Create your first invoice"
echo ""
echo "For more information, see INVOICE_FEATURE.md"
echo ""
