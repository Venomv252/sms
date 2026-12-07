#!/bin/bash

# Invoice API Test Script
# This script tests the invoice management API endpoints

API_URL="${API_URL:-http://localhost:5000/api}"
TOKEN="${JWT_TOKEN:-}"

echo "=========================================="
echo "Invoice API Test Script"
echo "=========================================="
echo ""

if [ -z "$TOKEN" ]; then
    echo "⚠️  Warning: JWT_TOKEN environment variable not set"
    echo "Please set it with: export JWT_TOKEN='your_token_here'"
    echo ""
    read -p "Enter your JWT token: " TOKEN
fi

if [ -z "$TOKEN" ]; then
    echo "❌ Error: Token is required"
    exit 1
fi

echo "Using API URL: $API_URL"
echo ""

# Test 1: Get all invoices
echo "📋 Test 1: GET /accountant/invoices"
echo "-------------------------------------------"
curl -s -X GET "$API_URL/accountant/invoices" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq '.'
echo ""
echo ""

# Test 2: Create a test invoice
echo "📝 Test 2: POST /accountant/invoices"
echo "-------------------------------------------"
INVOICE_RESPONSE=$(curl -s -X POST "$API_URL/accountant/invoices" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "BILL_PAYMENT",
    "clientName": "Test Vendor",
    "clientEmail": "vendor@test.com",
    "clientPhone": "+91 9876543210",
    "description": "Test invoice for API verification",
    "notes": "This is a test invoice created by the test script",
    "items": [
      {
        "description": "Test Item 1",
        "quantity": 2,
        "unitPrice": 500.00
      },
      {
        "description": "Test Item 2",
        "quantity": 1,
        "unitPrice": 1000.00
      }
    ],
    "taxAmount": 360.00,
    "discountAmount": 0,
    "invoiceDate": "'$(date +%Y-%m-%d)'",
    "status": "ISSUED"
  }')

echo "$INVOICE_RESPONSE" | jq '.'
INVOICE_ID=$(echo "$INVOICE_RESPONSE" | jq -r '.data.id')
echo ""
echo "Created Invoice ID: $INVOICE_ID"
echo ""
echo ""

if [ "$INVOICE_ID" != "null" ] && [ -n "$INVOICE_ID" ]; then
    # Test 3: Get single invoice
    echo "🔍 Test 3: GET /accountant/invoices/:id"
    echo "-------------------------------------------"
    curl -s -X GET "$API_URL/accountant/invoices/$INVOICE_ID" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" | jq '.'
    echo ""
    echo ""

    # Test 4: Update invoice (mark as paid)
    echo "✅ Test 4: PATCH /accountant/invoices/:id (Mark as Paid)"
    echo "-------------------------------------------"
    curl -s -X PATCH "$API_URL/accountant/invoices/$INVOICE_ID" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d '{
        "status": "PAID",
        "paidDate": "'$(date +%Y-%m-%d)'",
        "paymentMethod": "Bank Transfer",
        "transactionId": "TEST'$(date +%s)'"
      }' | jq '.'
    echo ""
    echo ""

    # Test 5: Get invoice PDF data
    echo "📄 Test 5: GET /accountant/invoices/:id/pdf"
    echo "-------------------------------------------"
    curl -s -X GET "$API_URL/accountant/invoices/$INVOICE_ID/pdf" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" | jq '.'
    echo ""
    echo ""
fi

# Test 6: Get invoices filtered by type
echo "🔎 Test 6: GET /accountant/invoices?type=bill"
echo "-------------------------------------------"
curl -s -X GET "$API_URL/accountant/invoices?type=bill" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" | jq '.data | length'
echo " bill invoices found"
echo ""
echo ""

echo "=========================================="
echo "✅ All Tests Complete!"
echo "=========================================="
echo ""

if [ "$INVOICE_ID" != "null" ] && [ -n "$INVOICE_ID" ]; then
    echo "Test invoice created with ID: $INVOICE_ID"
    echo "You can view it in the Accountant Dashboard"
else
    echo "⚠️  Warning: Invoice creation may have failed"
    echo "Check the API response above for errors"
fi

echo ""
