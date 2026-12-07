# Invoice Feature Setup Script (PowerShell)
# This script sets up the invoice management feature for the SMS backend

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Invoice Feature Setup" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the backend directory
if (-not (Test-Path "package.json")) {
    Write-Host "❌ Error: package.json not found. Please run this script from the backend directory." -ForegroundColor Red
    exit 1
}

Write-Host "✅ Found backend directory" -ForegroundColor Green
Write-Host ""

# Step 1: Generate Prisma Client
Write-Host "📦 Generating Prisma Client..." -ForegroundColor Yellow
npm run db:generate
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to generate Prisma Client" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Prisma Client generated" -ForegroundColor Green
Write-Host ""

# Step 2: Run migrations
Write-Host "🗄️  Running database migrations..." -ForegroundColor Yellow
npm run db:deploy
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to run migrations" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Migrations applied successfully" -ForegroundColor Green
Write-Host ""

# Step 3: Check migration status
Write-Host "📊 Checking migration status..." -ForegroundColor Yellow
npm run db:status
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Invoice Feature Setup Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Restart your backend server"
Write-Host "2. Log in as an Accountant user"
Write-Host "3. Navigate to Invoice Management"
Write-Host "4. Create your first invoice"
Write-Host ""
Write-Host "For more information, see INVOICE_FEATURE.md" -ForegroundColor Cyan
Write-Host ""
