import React, { useState, useEffect } from "react";
import { FileText, Plus, Download, Eye, Search, Filter, Edit, Trash2, CheckCircle, XCircle } from "lucide-react";
import { apiGet, apiPost, apiPatch, apiDelete } from "../../../api.js";

export default function InvoiceManagement({ setError, setMessage }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  useEffect(() => {
    fetchInvoices();
  }, [filterType]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await apiGet(`/accountant/invoices?type=${filterType}`);
      setInvoices(response || []);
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
      setSelectedInvoice(response);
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
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', maxHeight: '90vh', overflow: 'auto' }}>
        <div className="modal-header">
          <h3><FileText size={20} /> Create New Invoice</h3>
          <button onClick={onClose} className="modal-close">×</button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', maxHeight: '90vh', overflow: 'auto' }}>
        <div className="modal-header">
          <h3><FileText size={20} /> Invoice Details</h3>
          <button onClick={onClose} className="modal-close">×</button>
        </div>
        
        <div style={{ padding: '24px' }}>
          {/* Invoice Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '16px', borderBottom: '2px solid var(--rp-border)' }}>
            <div>
              <h2 style={{ margin: '0 0 8px 0' }}>{invoice.invoiceNumber}</h2>
              <span 
                style={{ 
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  background: getStatusColor(invoice.status),
                  color: 'white'
                }}
              >
                {invoice.status}
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div><strong>Invoice Date:</strong> {new Date(invoice.invoiceDate).toLocaleDateString()}</div>
              {invoice.dueDate && (
                <div><strong>Due Date:</strong> {new Date(invoice.dueDate).toLocaleDateString()}</div>
              )}
              {invoice.paidDate && (
                <div style={{ color: '#10b981' }}><strong>Paid Date:</strong> {new Date(invoice.paidDate).toLocaleDateString()}</div>
              )}
            </div>
          </div>

          {/* Client Information */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ marginBottom: '8px' }}>Bill To:</h4>
            <div style={{ padding: '12px', background: 'var(--rp-hover)', borderRadius: '8px' }}>
              <div style={{ marginBottom: '4px' }}><strong>{invoice.clientName}</strong></div>
              {invoice.clientEmail && <div style={{ fontSize: '14px', color: 'var(--rp-muted)' }}>{invoice.clientEmail}</div>}
              {invoice.clientPhone && <div style={{ fontSize: '14px', color: 'var(--rp-muted)' }}>{invoice.clientPhone}</div>}
              {invoice.clientAddress && <div style={{ fontSize: '14px', color: 'var(--rp-muted)', marginTop: '4px' }}>{invoice.clientAddress}</div>}
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ marginBottom: '8px' }}>Description:</h4>
            <p style={{ margin: 0, color: 'var(--rp-muted)' }}>{invoice.description}</p>
            {invoice.notes && (
              <>
                <h4 style={{ marginTop: '12px', marginBottom: '8px' }}>Notes:</h4>
                <p style={{ margin: 0, color: 'var(--rp-muted)', fontSize: '14px' }}>{invoice.notes}</p>
              </>
            )}
          </div>

          {/* Invoice Items */}
          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ marginBottom: '12px' }}>Items:</h4>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--rp-hover)' }}>
                  <th style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid var(--rp-border)' }}>Description</th>
                  <th style={{ padding: '12px', textAlign: 'center', borderBottom: '2px solid var(--rp-border)' }}>Qty</th>
                  <th style={{ padding: '12px', textAlign: 'right', borderBottom: '2px solid var(--rp-border)' }}>Unit Price</th>
                  <th style={{ padding: '12px', textAlign: 'right', borderBottom: '2px solid var(--rp-border)' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id || index}>
                    <td style={{ padding: '12px', borderBottom: '1px solid var(--rp-border)' }}>{item.description}</td>
                    <td style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid var(--rp-border)' }}>{item.quantity}</td>
                    <td style={{ padding: '12px', textAlign: 'right', borderBottom: '1px solid var(--rp-border)' }}>₹{item.unitPrice.toFixed(2)}</td>
                    <td style={{ padding: '12px', textAlign: 'right', borderBottom: '1px solid var(--rp-border)' }}>₹{item.amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div style={{ padding: '16px', background: 'var(--rp-hover)', borderRadius: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>Subtotal:</span>
              <strong>₹{invoice.subtotal.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--rp-muted)' }}>
              <span>Tax:</span>
              <span>₹{invoice.taxAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: 'var(--rp-muted)' }}>
              <span>Discount:</span>
              <span>-₹{invoice.discountAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', paddingTop: '12px', borderTop: '2px solid var(--rp-border)' }}>
              <strong>Total Amount:</strong>
              <strong style={{ color: 'var(--rp-primary)' }}>₹{invoice.totalAmount.toFixed(2)}</strong>
            </div>
          </div>

          {/* Payment Information */}
          {(invoice.paymentMethod || invoice.transactionId) && (
            <div style={{ marginTop: '24px', padding: '12px', background: '#10b98120', borderRadius: '8px', border: '1px solid #10b981' }}>
              <h4 style={{ margin: '0 0 8px 0', color: '#10b981' }}>Payment Information</h4>
              {invoice.paymentMethod && <div style={{ fontSize: '14px' }}><strong>Method:</strong> {invoice.paymentMethod}</div>}
              {invoice.transactionId && <div style={{ fontSize: '14px' }}><strong>Transaction ID:</strong> {invoice.transactionId}</div>}
              {invoice.paymentReference && <div style={{ fontSize: '14px' }}><strong>Reference:</strong> {invoice.paymentReference}</div>}
            </div>
          )}

          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={onClose} className="director-submit">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
