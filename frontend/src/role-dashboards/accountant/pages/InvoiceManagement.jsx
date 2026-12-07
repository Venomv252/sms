import React, { useState, useEffect } from "react";
import { FileText, Plus, Download, Eye, Search, Filter, Edit, Trash2, CheckCircle, XCircle, Printer } from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";
import "./InvoiceManagement.css";

export default function InvoiceManagement({ setError, setMessage }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [schoolInfo, setSchoolInfo] = useState(null);

  useEffect(() => {
    fetchInvoices();
  }, [filterType]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await apiGet(`/accountant/invoices?type=${filterType}`);
      setInvoices(response || []);
      
      // Store school information if available
      if (response && typeof response === 'object' && response.data) {
        setInvoices(response.data || []);
        if (response.school) {
          setSchoolInfo(response.school);
        }
      } else {
        setInvoices(response || []);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch invoices");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (invoiceId) => {
    if (!confirm("Are you sure you want to delete this draft invoice?")) return;

    try {
      await apiDelete(`/accountant/invoices/${invoiceId}`);
      setMessage("Invoice deleted successfully");
      fetchInvoices();
    } catch (err) {
      setError(err.message || "Failed to delete invoice");
    }
  };

  const handleMarkPaid = async (invoiceId) => {
    try {
      await apiPatch(`/accountant/invoices/${invoiceId}`, {
        status: "PAID",
        paidDate: new Date().toISOString()
      });
      setMessage("Invoice marked as paid");
      fetchInvoices();
    } catch (err) {
      setError(err.message || "Failed to update invoice");
    }
  };

  const handleViewInvoice = async (invoiceId) => {
    try {
      const response = await apiGet(`/accountant/invoices/${invoiceId}`);
      
      // Handle response format
      let invoiceData, school;
      if (response && typeof response === 'object') {
        if (response.data) {
          invoiceData = response.data;
          school = response.school;
        } else {
          invoiceData = response;
        }
      }
      
      setSelectedInvoice({
        ...invoiceData,
        school: school || schoolInfo // Use fetched school or cached school info
      });
      setShowViewModal(true);
    } catch (err) {
      setError(err.message || "Failed to load invoice details");
    }
  };

  const filteredInvoices = invoices.filter(invoice => {
    const searchLower = searchTerm.toLowerCase();
    return (
      invoice.invoiceNumber.toLowerCase().includes(searchLower) ||
      invoice.clientName?.toLowerCase().includes(searchLower) ||
      invoice.description?.toLowerCase().includes(searchLower)
    );
  });

  const getStatusColor = (status) => {
    const colors = {
      DRAFT: 'gray',
      ISSUED: 'blue',
      PAID: 'green',
      OVERDUE: 'red',
      CANCELLED: 'orange'
    };
    return colors[status] || 'gray';
  };

  return (
    <>
      <section className="superadmin-panel">
        <div className="superadmin-section-title">
          <div>
            <h2><FileText size={19} /> Invoice Management</h2>
            <p>Create and manage invoices for bills, salaries, and receipts</p>
          </div>
          <button 
            className="director-submit"
            onClick={() => setShowCreateModal(true)}
            style={{ marginLeft: 'auto' }}
          >
            <Plus size={16} />
            Create Invoice
          </button>
        </div>

        <div className="accountant-filter-bar" style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--rp-muted)' }} />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '40px', width: '100%' }}
            />
          </div>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ minWidth: '150px' }}>
            <option value="all">All Invoices</option>
            <option value="bill">Bill Payments</option>
            <option value="salary">Salary Payments</option>
            <option value="fee">Fee Receipts</option>
            <option value="other">Other</option>
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--rp-muted)' }}>
            Loading invoices...
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--rp-muted)' }}>
            <FileText size={48} style={{ opacity: 0.3, marginBottom: '16px' }} />
            <p>No invoices found</p>
            <button 
              className="director-submit" 
              onClick={() => setShowCreateModal(true)}
              style={{ marginTop: '16px' }}
            >
              <Plus size={16} />
              Create Your First Invoice
            </button>
          </div>
        ) : (
          <div className="accountant-table-wrapper">
            <table className="accountant-data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Type</th>
                  <th>Client/Recipient</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map(invoice => (
                  <tr key={invoice.id}>
                    <td><strong>{invoice.invoiceNumber}</strong></td>
                    <td>
                      <span className={`status-badge`} style={{ background: 'var(--rp-hover)', color: 'var(--rp-fg)' }}>
                        {invoice.type?.replace('-', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td>{invoice.clientName || '-'}</td>
                    <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {invoice.description || '-'}
                    </td>
                    <td><strong>₹{invoice.amount?.toLocaleString()}</strong></td>
                    <td>{new Date(invoice.date).toLocaleDateString()}</td>
                    <td>
                      <span 
                        className={`status-badge`}
                        style={{ 
                          background: getStatusColor(invoice.status) === 'green' ? '#10b981' :
                                     getStatusColor(invoice.status) === 'red' ? '#ef4444' :
                                     getStatusColor(invoice.status) === 'blue' ? '#3b82f6' :
                                     getStatusColor(invoice.status) === 'orange' ? '#f59e0b' : '#6b7280',
                          color: 'white'
                        }}
                      >
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          className="icon-button"
                          title="View Invoice"
                          onClick={() => handleViewInvoice(invoice.id)}
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          className="icon-button"
                          title="Print Invoice"
                          onClick={() => {
                            handleViewInvoice(invoice.id);
                            setTimeout(() => window.print(), 500);
                          }}
                        >
                          <Printer size={16} />
                        </button>
                        {invoice.status === 'ISSUED' && (
                          <button 
                            className="icon-button"
                            title="Mark as Paid"
                            onClick={() => handleMarkPaid(invoice.id)}
                            style={{ color: '#10b981' }}
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {invoice.status === 'DRAFT' && (
                          <button 
                            className="icon-button"
                            title="Delete Draft"
                            onClick={() => handleDelete(invoice.id)}
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showCreateModal && (
        <CreateInvoiceModal 
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchInvoices();
            setMessage("Invoice created successfully");
          }}
          setError={setError}
        />
      )}

      {showViewModal && selectedInvoice && (
        <ViewInvoiceModal
          invoice={selectedInvoice}
          onClose={() => {
            setShowViewModal(false);
            setSelectedInvoice(null);
          }}
        />
      )}
    </>
  );
}

function CreateInvoiceModal({ onClose, onSuccess, setError }) {
  const [formData, setFormData] = useState({
    type: "BILL_PAYMENT",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    clientAddress: "",
    description: "",
    notes: "",
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: "",
    status: "ISSUED",
    taxAmount: "0",
    discountAmount: "0",
    items: [
      { description: "", quantity: 1, unitPrice: "" }
    ]
  });

  const [submitting, setSubmitting] = useState(false);

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { description: "", quantity: 1, unitPrice: "" }]
    }));
  };

  const removeItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItem = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const calculateTotal = () => {
    const subtotal = formData.items.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unitPrice) || 0;
      return sum + (qty * price);
    }, 0);

    const tax = parseFloat(formData.taxAmount) || 0;
    const discount = parseFloat(formData.discountAmount) || 0;
    const total = subtotal + tax - discount;

    return {
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      discount: discount.toFixed(2),
      total: total.toFixed(2)
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate items
    if (formData.items.length === 0) {
      setError("Please add at least one item");
      return;
    }

    const hasEmptyItems = formData.items.some(item => 
      !item.description || !item.unitPrice || item.quantity <= 0
    );

    if (hasEmptyItems) {
      setError("Please fill in all item details");
      return;
    }

    try {
      setSubmitting(true);
      await apiPost("/accountant/invoices", formData);
      onSuccess();
    } catch (err) {
      setError(err.message || "Failed to create invoice");
    } finally {
      setSubmitting(false);
    }
  };

  const totals = calculateTotal();

  return (
    <div 
      className="modal-overlay" 
      onClick={onClose} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px'
      }}
    >
      <div 
        className="modal-content" 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: '900px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          position: 'relative',
          zIndex: 10000
        }}
      >
        <div className="modal-header" style={{
          padding: '20px 24px',
          borderBottom: '2px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#f9fafb',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '20px', fontWeight: 'bold', color: '#111827' }}>
            <FileText size={20} /> Create New Invoice
          </h3>
          <button 
            onClick={onClose} 
            className="modal-close" 
            style={{
              fontSize: '28px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#6b7280',
              lineHeight: 1,
              padding: '0 8px'
            }}
          >×</button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: '24px', backgroundColor: '#ffffff' }}>
          <div className="director-create-grid">
            <label>
              Invoice Type *
              <select 
                value={formData.type} 
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
                required
              >
                <option value="BILL_PAYMENT">Bill Payment</option>
                <option value="SALARY_PAYMENT">Salary Payment</option>
                <option value="FEE_RECEIPT">Fee Receipt</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label>
              Status *
              <select 
                value={formData.status} 
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                required
              >
                <option value="DRAFT">Draft</option>
                <option value="ISSUED">Issued</option>
              </select>
            </label>

            <label>
              Client/Recipient Name *
              <input
                value={formData.clientName}
                onChange={(e) => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
                required
                placeholder="Enter name"
              />
            </label>

            <label>
              Client Email
              <input
                type="email"
                value={formData.clientEmail}
                onChange={(e) => setFormData(prev => ({ ...prev, clientEmail: e.target.value }))}
                placeholder="email@example.com"
              />
            </label>

            <label>
              Client Phone
              <input
                type="tel"
                value={formData.clientPhone}
                onChange={(e) => setFormData(prev => ({ ...prev, clientPhone: e.target.value }))}
                placeholder="+91 1234567890"
              />
            </label>

            <label>
              Invoice Date *
              <input
                type="date"
                value={formData.invoiceDate}
                onChange={(e) => setFormData(prev => ({ ...prev, invoiceDate: e.target.value }))}
                required
              />
            </label>

            <label>
              Due Date
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                min={formData.invoiceDate}
              />
            </label>

            <label style={{ gridColumn: '1 / -1' }}>
              Client Address
              <input
                value={formData.clientAddress}
                onChange={(e) => setFormData(prev => ({ ...prev, clientAddress: e.target.value }))}
                placeholder="Full address"
              />
            </label>

            <label style={{ gridColumn: '1 / -1' }}>
              Description *
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
                rows={2}
                placeholder="Brief description of the invoice"
              />
            </label>

            <label style={{ gridColumn: '1 / -1' }}>
              Notes
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                rows={2}
                placeholder="Additional notes (optional)"
              />
            </label>
          </div>

          <div style={{ marginTop: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h4 style={{ margin: 0 }}>Invoice Items *</h4>
              <button type="button" onClick={addItem} className="director-submit" style={{ padding: '6px 12px', fontSize: '14px' }}>
                <Plus size={14} />
                Add Item
              </button>
            </div>

            {formData.items.map((item, index) => (
              <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 100px 120px 120px 40px', gap: '12px', marginBottom: '12px', alignItems: 'end' }}>
                <input
                  placeholder="Item description *"
                  value={item.description}
                  onChange={(e) => updateItem(index, 'description', e.target.value)}
                  required
                />
                <input
                  type="number"
                  placeholder="Qty *"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  min="1"
                  required
                />
                <input
                  type="number"
                  placeholder="Price *"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(index, 'unitPrice', e.target.value)}
                  min="0"
                  step="0.01"
                  required
                />
                <div style={{ padding: '8px', background: 'var(--rp-hover)', borderRadius: '4px', textAlign: 'right' }}>
                  ₹{((parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0)).toFixed(2)}
                </div>
                {formData.items.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeItem(index)}
                    style={{ padding: '8px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                    title="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ marginTop: '24px', padding: '16px', background: 'var(--rp-hover)', borderRadius: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <label>
                Tax Amount (₹)
                <input
                  type="number"
                  value={formData.taxAmount}
                  onChange={(e) => setFormData(prev => ({ ...prev, taxAmount: e.target.value }))}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
              <label>
                Discount Amount (₹)
                <input
                  type="number"
                  value={formData.discountAmount}
                  onChange={(e) => setFormData(prev => ({ ...prev, discountAmount: e.target.value }))}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
              </label>
            </div>

            <div style={{ marginTop: '16px', borderTop: '1px solid var(--rp-border)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span>Subtotal:</span>
                <strong>₹{totals.subtotal}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--rp-muted)' }}>
                <span>Tax:</span>
                <span>₹{totals.tax}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--rp-muted)' }}>
                <span>Discount:</span>
                <span>-₹{totals.discount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', paddingTop: '8px', borderTop: '2px solid var(--rp-border)' }}>
                <strong>Total Amount:</strong>
                <strong style={{ color: 'var(--rp-primary)' }}>₹{totals.total}</strong>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="director-submit" style={{ background: 'var(--rp-border)' }}>
              Cancel
            </button>
            <button type="submit" className="director-submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ViewInvoiceModal({ invoice, onClose }) {
  const getStatusColor = (status) => {
    const colors = {
      DRAFT: '#6b7280',
      ISSUED: '#3b82f6',
      PAID: '#10b981',
      OVERDUE: '#ef4444',
      CANCELLED: '#f59e0b'
    };
    return colors[status] || '#6b7280';
  };

  const handlePrint = () => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow pop-ups to print invoices');
      return;
    }

    // Get school information
    const schoolName = invoice.school?.name || 'School Name';
    const schoolAddress = invoice.school?.address || '';
    const schoolCode = invoice.school?.code || '';

    // Generate HTML content for printing
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Invoice ${invoice.invoiceNumber}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: Arial, sans-serif;
            padding: 20mm;
            background: white;
            color: #000;
          }
          .school-header {
            text-align: center;
            margin-bottom: 25px;
            padding-bottom: 20px;
            border-bottom: 3px solid #333;
          }
          .school-name {
            font-size: 32px;
            font-weight: bold;
            color: #1a1a1a;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .school-details {
            font-size: 13px;
            color: #666;
            line-height: 1.6;
          }
          .school-code {
            font-weight: 600;
            color: #333;
            margin-top: 4px;
          }
          .invoice-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #333;
          }
          .invoice-number {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .status-badge {
            display: inline-block;
            padding: 6px 16px;
            border: 2px solid #333;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .invoice-dates {
            text-align: right;
            font-size: 14px;
            line-height: 1.8;
          }
          .section {
            margin-bottom: 25px;
          }
          .section-title {
            font-size: 12px;
            font-weight: bold;
            color: #666;
            text-transform: uppercase;
            margin-bottom: 10px;
            letter-spacing: 0.5px;
          }
          .client-box {
            padding: 15px;
            background: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 5px;
          }
          .client-name {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 8px;
          }
          .client-info {
            font-size: 13px;
            color: #666;
            line-height: 1.6;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          th, td {
            padding: 12px;
            text-align: left;
            border: 1px solid #333;
          }
          th {
            background: #f5f5f5;
            font-weight: bold;
            font-size: 12px;
            text-transform: uppercase;
          }
          td {
            font-size: 13px;
          }
          .text-right {
            text-align: right;
          }
          .text-center {
            text-align: center;
          }
          .totals-box {
            margin-top: 20px;
            padding: 20px;
            background: #f9f9f9;
            border: 1px solid #ddd;
            border-radius: 5px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            font-size: 14px;
          }
          .total-row.final {
            padding-top: 15px;
            margin-top: 10px;
            border-top: 2px solid #333;
            font-size: 18px;
            font-weight: bold;
          }
          .payment-info {
            margin-top: 25px;
            padding: 15px;
            background: #e8f5e9;
            border: 1px solid #4caf50;
            border-radius: 5px;
          }
          .payment-title {
            font-weight: bold;
            color: #2e7d32;
            margin-bottom: 10px;
            font-size: 14px;
          }
          .payment-detail {
            font-size: 13px;
            margin: 5px 0;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="school-header">
          <div class="school-name">${schoolName}</div>
          <div class="school-details">
            ${schoolAddress ? `<div>${schoolAddress}</div>` : ''}
            ${schoolCode ? `<div class="school-code">School Code: ${schoolCode}</div>` : ''}
          </div>
        </div>

        <div class="invoice-header">
          <div>
            <div class="invoice-number">${invoice.invoiceNumber}</div>
            <span class="status-badge">${invoice.status}</span>
          </div>
          <div class="invoice-dates">
            <div><strong>Invoice Date:</strong> ${new Date(invoice.invoiceDate).toLocaleDateString()}</div>
            ${invoice.dueDate ? `<div><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</div>` : ''}
            ${invoice.paidDate ? `<div style="color: #2e7d32;"><strong>Paid Date:</strong> ${new Date(invoice.paidDate).toLocaleDateString()}</div>` : ''}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Bill To:</div>
          <div class="client-box">
            <div class="client-name">${invoice.clientName}</div>
            <div class="client-info">
              ${invoice.clientEmail ? `<div>${invoice.clientEmail}</div>` : ''}
              ${invoice.clientPhone ? `<div>${invoice.clientPhone}</div>` : ''}
              ${invoice.clientAddress ? `<div style="margin-top: 8px;">${invoice.clientAddress}</div>` : ''}
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Description:</div>
          <p style="font-size: 14px; line-height: 1.6;">${invoice.description}</p>
          ${invoice.notes ? `
            <div style="margin-top: 15px;">
              <div class="section-title">Notes:</div>
              <p style="font-size: 13px; color: #666; line-height: 1.6;">${invoice.notes}</p>
            </div>
          ` : ''}
        </div>

        <div class="section">
          <div class="section-title">Items:</div>
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th class="text-center">Qty</th>
                <th class="text-right">Unit Price</th>
                <th class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${invoice.items.map(item => `
                <tr>
                  <td>${item.description}</td>
                  <td class="text-center">${item.quantity}</td>
                  <td class="text-right">₹${item.unitPrice.toFixed(2)}</td>
                  <td class="text-right"><strong>₹${item.amount.toFixed(2)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="totals-box">
          <div class="total-row">
            <span>Subtotal:</span>
            <strong>₹${invoice.subtotal.toFixed(2)}</strong>
          </div>
          <div class="total-row" style="color: #666;">
            <span>Tax:</span>
            <span>₹${invoice.taxAmount.toFixed(2)}</span>
          </div>
          <div class="total-row" style="color: #666;">
            <span>Discount:</span>
            <span>-₹${invoice.discountAmount.toFixed(2)}</span>
          </div>
          <div class="total-row final">
            <span>Total Amount:</span>
            <span>₹${invoice.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        ${(invoice.paymentMethod || invoice.transactionId) ? `
          <div class="payment-info">
            <div class="payment-title">Payment Information</div>
            ${invoice.paymentMethod ? `<div class="payment-detail"><strong>Method:</strong> ${invoice.paymentMethod}</div>` : ''}
            ${invoice.transactionId ? `<div class="payment-detail"><strong>Transaction ID:</strong> ${invoice.transactionId}</div>` : ''}
            ${invoice.paymentReference ? `<div class="payment-detail"><strong>Reference:</strong> ${invoice.paymentReference}</div>` : ''}
          </div>
        ` : ''}
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Wait for content to load, then print
    printWindow.onload = function() {
      printWindow.focus();
      printWindow.print();
      printWindow.onafterprint = function() {
        printWindow.close();
      };
    };
  };

  return (
    <div 
      className="modal-overlay invoice-modal-overlay" 
      onClick={onClose} 
      style={{ 
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px'
      }}
    >
      <div 
        className="modal-content invoice-view-modal" 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: '900px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          position: 'relative',
          zIndex: 10000
        }}
      >
        <div className="modal-header no-print" style={{
          padding: '20px 24px',
          borderBottom: '2px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#f9fafb'
        }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '20px', fontWeight: 'bold', color: '#111827' }}>
            <FileText size={20} /> Invoice Details
          </h3>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              onClick={handlePrint}
              className="icon-button"
              title="Print Invoice"
              style={{
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              <Printer size={16} />
              Print
            </button>
            <button 
              onClick={onClose} 
              className="modal-close" 
              style={{
                fontSize: '28px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#6b7280',
                lineHeight: 1,
                padding: '0 8px'
              }}
            >×</button>
          </div>
        </div>
        
        <div className="invoice-print-content" style={{ padding: '32px', backgroundColor: '#ffffff' }}>
          {/* School Header */}
          {invoice.school && (
            <div style={{ textAlign: 'center', marginBottom: '32px', paddingBottom: '20px', borderBottom: '3px solid #e5e7eb' }}>
              <h1 style={{ margin: '0 0 8px 0', fontSize: '32px', fontWeight: 'bold', color: '#111827', textTransform: 'uppercase', letterSpacing: '1px' }}>
                {invoice.school.name}
              </h1>
              {invoice.school.address && (
                <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>{invoice.school.address}</div>
              )}
              {invoice.school.code && (
                <div style={{ fontSize: '13px', color: '#374151', fontWeight: '600' }}>School Code: {invoice.school.code}</div>
              )}
            </div>
          )}

          {/* Invoice Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px', paddingBottom: '20px', borderBottom: '2px solid #e5e7eb' }}>
            <div>
              <h2 style={{ margin: '0 0 12px 0', fontSize: '28px', fontWeight: 'bold', color: '#111827' }}>{invoice.invoiceNumber}</h2>
              <span 
                style={{ 
                  display: 'inline-block',
                  padding: '6px 16px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  background: getStatusColor(invoice.status),
                  color: 'white',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}
              >
                {invoice.status}
              </span>
            </div>
            <div style={{ textAlign: 'right', fontSize: '14px', lineHeight: '1.8' }}>
              <div style={{ marginBottom: '4px' }}><strong style={{ color: '#374151' }}>Invoice Date:</strong> <span style={{ color: '#6b7280' }}>{new Date(invoice.invoiceDate).toLocaleDateString()}</span></div>
              {invoice.dueDate && (
                <div style={{ marginBottom: '4px' }}><strong style={{ color: '#374151' }}>Due Date:</strong> <span style={{ color: '#6b7280' }}>{new Date(invoice.dueDate).toLocaleDateString()}</span></div>
              )}
              {invoice.paidDate && (
                <div style={{ color: '#10b981', fontWeight: '500' }}><strong>Paid Date:</strong> {new Date(invoice.paidDate).toLocaleDateString()}</div>
              )}
            </div>
          </div>

          {/* Client Information */}
          <div style={{ marginBottom: '32px' }}>
            <h4 style={{ marginBottom: '12px', fontSize: '14px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bill To:</h4>
            <div style={{ padding: '16px', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ marginBottom: '6px', fontSize: '16px', fontWeight: 'bold', color: '#111827' }}>{invoice.clientName}</div>
              {invoice.clientEmail && <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>{invoice.clientEmail}</div>}
              {invoice.clientPhone && <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '4px' }}>{invoice.clientPhone}</div>}
              {invoice.clientAddress && <div style={{ fontSize: '14px', color: '#6b7280', marginTop: '8px' }}>{invoice.clientAddress}</div>}
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: '32px' }}>
            <h4 style={{ marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Description:</h4>
            <p style={{ margin: 0, color: '#374151', fontSize: '14px', lineHeight: '1.6' }}>{invoice.description}</p>
            {invoice.notes && (
              <>
                <h4 style={{ marginTop: '16px', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Notes:</h4>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '13px', lineHeight: '1.6' }}>{invoice.notes}</p>
              </>
            )}
          </div>

          {/* Invoice Items */}
          <div style={{ marginBottom: '32px' }}>
            <h4 style={{ marginBottom: '16px', fontSize: '14px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Items:</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #e5e7eb' }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb' }}>
                  <th style={{ padding: '14px 12px', textAlign: 'left', borderBottom: '2px solid #e5e7eb', fontSize: '13px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Description</th>
                  <th style={{ padding: '14px 12px', textAlign: 'center', borderBottom: '2px solid #e5e7eb', fontSize: '13px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Qty</th>
                  <th style={{ padding: '14px 12px', textAlign: 'right', borderBottom: '2px solid #e5e7eb', fontSize: '13px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Unit Price</th>
                  <th style={{ padding: '14px 12px', textAlign: 'right', borderBottom: '2px solid #e5e7eb', fontSize: '13px', fontWeight: '600', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id || index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '14px 12px', fontSize: '14px', color: '#374151' }}>{item.description}</td>
                    <td style={{ padding: '14px 12px', textAlign: 'center', fontSize: '14px', color: '#374151' }}>{item.quantity}</td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', fontSize: '14px', color: '#374151' }}>₹{item.unitPrice.toFixed(2)}</td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', fontSize: '14px', fontWeight: '500', color: '#111827' }}>₹{item.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div style={{ padding: '20px', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}>
              <span style={{ color: '#6b7280' }}>Subtotal:</span>
              <strong style={{ color: '#111827' }}>₹{invoice.subtotal.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px', color: '#6b7280' }}>
              <span>Tax:</span>
              <span>₹{invoice.taxAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '14px', color: '#6b7280' }}>
              <span>Discount:</span>
              <span>-₹{invoice.discountAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', paddingTop: '16px', borderTop: '2px solid #d1d5db' }}>
              <strong style={{ color: '#111827' }}>Total Amount:</strong>
              <strong style={{ color: '#3b82f6' }}>₹{invoice.totalAmount.toFixed(2)}</strong>
            </div>
          </div>

          {/* Payment Information */}
          {(invoice.paymentMethod || invoice.transactionId) && (
            <div style={{ marginTop: '32px', padding: '16px', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #10b981' }}>
              <h4 style={{ margin: '0 0 12px 0', color: '#059669', fontSize: '14px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Payment Information</h4>
              {invoice.paymentMethod && <div style={{ fontSize: '14px', marginBottom: '4px', color: '#047857' }}><strong>Method:</strong> {invoice.paymentMethod}</div>}
              {invoice.transactionId && <div style={{ fontSize: '14px', marginBottom: '4px', color: '#047857' }}><strong>Transaction ID:</strong> {invoice.transactionId}</div>}
              {invoice.paymentReference && <div style={{ fontSize: '14px', color: '#047857' }}><strong>Reference:</strong> {invoice.paymentReference}</div>}
            </div>
          )}

          <div className="no-print" style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button 
              onClick={handlePrint}
              className="director-submit"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              <Printer size={16} />
              Print Invoice
            </button>
            <button 
              onClick={onClose} 
              className="director-submit" 
              style={{
                padding: '10px 20px',
                backgroundColor: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
