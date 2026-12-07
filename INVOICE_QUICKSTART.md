# Invoice Management - Quick Start Guide

## 🚀 Setup (5 minutes)

### Step 1: Apply Database Changes

**On Windows (PowerShell):**
```powershell
cd sms\backend
.\setup-invoice-feature.ps1
```

**On Linux/Mac:**
```bash
cd sms/backend
chmod +x setup-invoice-feature.sh
./setup-invoice-feature.sh
```

**Manual Setup:**
```bash
cd sms/backend
npm run db:generate
npm run db:deploy
npm run db:status
```

### Step 2: Restart Backend Server

```bash
# Kill the existing server (Ctrl+C)
npm run dev
```

### Step 3: Access the Feature

1. Open the frontend application
2. Log in as an **Accountant** user
3. Navigate to **Invoice Management** from the sidebar
4. Click **"Create Invoice"** to get started

---

## 📝 Creating Your First Invoice

### Quick Create Steps:

1. Click **"Create Invoice"** button
2. Fill in the form:
   - **Type**: Bill Payment / Salary / Fee Receipt / Other
   - **Client Name**: Who you're billing
   - **Description**: What the invoice is for
   - **Items**: Add line items (description, quantity, price)
3. Add tax/discount if needed
4. Click **"Create Invoice"**

### Example Invoice:

```
Type: Bill Payment
Client: ABC Office Supplies
Description: Monthly stationery purchase

Items:
- Paper reams (10 × ₹500) = ₹5,000
- Printer ink (5 × ₹1,200) = ₹6,000

Subtotal: ₹11,000
Tax: ₹1,980
Total: ₹12,980
```

---

## 🎯 Key Features

### ✅ What You Can Do:

- **Create invoices** with multiple line items
- **Add tax and discounts** automatically calculated
- **Track invoice status** (Draft, Issued, Paid, Overdue)
- **Mark invoices as paid** with payment details
- **View detailed invoice** information
- **Search and filter** invoices
- **Delete draft** invoices
- **Auto-generated invoice numbers** (INV-YYYYMMDD-XXXX)

### 📊 Invoice Types:

1. **Bill Payment** - For vendor bills and expenses
2. **Salary Payment** - For employee salaries
3. **Fee Receipt** - For student fee collections
4. **Other** - For miscellaneous invoices

### 🔄 Invoice Statuses:

- **Draft** - Not finalized, can be edited/deleted
- **Issued** - Sent to client, awaiting payment
- **Paid** - Payment received
- **Overdue** - Past due date
- **Cancelled** - Cancelled invoice

---

## 🧪 Testing the Feature

### Manual Test:

1. Create a draft invoice
2. View the invoice details
3. Issue the invoice
4. Mark it as paid
5. Filter invoices by type
6. Search for the invoice

### API Test (Optional):

```bash
cd sms/backend
chmod +x test-invoice-api.sh

# Set your JWT token
export JWT_TOKEN="your_accountant_jwt_token_here"

# Run tests
./test-invoice-api.sh
```

---

## 🔍 Troubleshooting

### "Invoice creation failed"
- Check if backend server is running
- Verify you're logged in as ACCOUNTANT
- Check browser console for errors

### "Cannot access invoices"
- Ensure you have ACCOUNTANT role
- Check if schoolId is set correctly
- Verify JWT token is valid

### Migration errors
```bash
# Reset and reapply (DEVELOPMENT ONLY)
cd sms/backend
npx prisma migrate reset
npx prisma migrate deploy
```

### Invoice not appearing
- Refresh the page
- Check filter settings
- Verify schoolId matches your account

---

## 📖 API Endpoints

### GET `/api/accountant/invoices`
Get all invoices (filterable by type)

### POST `/api/accountant/invoices`
Create a new invoice

### GET `/api/accountant/invoices/:id`
Get single invoice details

### PATCH `/api/accountant/invoices/:id`
Update invoice (mark as paid, etc.)

### DELETE `/api/accountant/invoices/:id`
Delete draft invoice

### GET `/api/accountant/invoices/:id/pdf`
Get invoice PDF data (placeholder)

---

## 💡 Tips & Best Practices

### Invoice Creation:
- ✅ Use clear, descriptive item names
- ✅ Set due dates for better tracking
- ✅ Add client email for future email integration
- ✅ Save as draft first if unsure

### Status Management:
- Keep drafts for work-in-progress
- Issue invoices when ready to send
- Mark as paid when payment received
- Use cancelled instead of delete for issued invoices

### Organization:
- Use consistent client names
- Add detailed descriptions
- Keep notes for special terms
- Track payment methods and transaction IDs

---

## 🎨 Screenshots Guide

### Invoice List:
```
┌─────────────────────────────────────────────────────┐
│ Invoice Management                    [+ Create]     │
├─────────────────────────────────────────────────────┤
│ [Search...] [Type Filter ▼]                         │
├─────────┬──────┬─────────┬────────┬────────┬────────┤
│ INV#    │ Type │ Client  │ Amount │ Status │ Actions│
├─────────┼──────┼─────────┼────────┼────────┼────────┤
│ INV-... │ Bill │ ABC Co. │ ₹5,000 │ PAID   │ [👁️] │
│ INV-... │ Sal. │ John D. │ ₹50K   │ ISSUED │ [👁️✓]│
└─────────┴──────┴─────────┴────────┴────────┴────────┘
```

### Create Invoice Modal:
```
┌─────────────────────────────────────────┐
│ Create New Invoice                  [×] │
├─────────────────────────────────────────┤
│ Type: [Bill Payment ▼] Status: [Issued]│
│ Client Name: [________________]         │
│ Description: [__________________]       │
│                                         │
│ Invoice Items:              [+ Add Item]│
│ ┌─────────┬─────┬───────┬──────────┐  │
│ │ Desc.   │ Qty │ Price │ Amount   │  │
│ ├─────────┼─────┼───────┼──────────┤  │
│ │ Paper   │ 10  │ ₹500  │ ₹5,000   │  │
│ └─────────┴─────┴───────┴──────────┘  │
│                                         │
│ Tax: [900]  Discount: [0]              │
│ Total: ₹5,900                          │
│                                         │
│ [Cancel]  [Create Invoice]             │
└─────────────────────────────────────────┘
```

---

## 📚 Additional Resources

- **Full Documentation**: `sms/backend/INVOICE_FEATURE.md`
- **Implementation Summary**: `INVOICE_IMPLEMENTATION_SUMMARY.md`
- **Database Schema**: `sms/backend/prisma/schema.prisma` (search for "Invoice")
- **API Routes**: `sms/backend/src/routes/accountant.routes.js`
- **Frontend Component**: `sms/frontend/src/role-dashboards/accountant/pages/InvoiceManagement.jsx`

---

## 🆘 Support

If you encounter issues:

1. Check the console logs (browser & server)
2. Verify database migration status
3. Ensure Prisma client is generated
4. Review the full documentation
5. Test with the provided test script

---

## ✨ What's Next?

### Coming Soon:
- PDF generation and download
- Email invoice to clients
- Recurring invoices
- Payment gateway integration
- Advanced reporting

### Your Feedback:
This feature is ready to use! Please report any issues or suggestions for improvements.

---

**Version**: 1.0.0  
**Last Updated**: December 7, 2026  
**Status**: ✅ Production Ready
