import React, { useState, useEffect } from 'react'
import { Download, CreditCard, Phone, Search } from 'lucide-react'
import { useSchoolInfo } from '../../hooks/useSchoolInfo.js'
import { useSelectedStudents } from '../ParentDashboardApp.jsx'
import { apiGet } from '../../api.js'

export default function FeePayment() {
  const [selectedPayment, setSelectedPayment] = useState('upi')
  const { schoolName, schoolEmailDomain } = useSchoolInfo()
  const { selectedStudentIds, children } = useSelectedStudents()
  const [feePayments, setFeePayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Get selected student from context
  const selectedStudent = children.find(child => child.id === selectedStudentIds[0])

  useEffect(() => {
    const fetchFeePayments = async () => {
      if (!selectedStudent) {
        setLoading(false)
        return
      }
      
      try {
        setLoading(true)
        const data = await apiGet('/fees')
        
        // Filter fees for selected student
        const studentFees = data.filter(
          fee => fee.studentId === selectedStudent.id
        )
        
        setFeePayments(studentFees)
        setError(null)
      } catch (err) {
        console.error('Error fetching fee payments:', err)
        setError('Failed to load fee payments')
      } finally {
        setLoading(false)
      }
    }

    fetchFeePayments()
  }, [selectedStudent])

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusInfo = (fee) => {
    if (fee.status === 'PAID') {
      return {
        label: 'Paid',
        color: 'tag-green',
        canPay: false
      }
    }
    
    const dueDate = new Date(fee.dueDate)
    const today = new Date()
    const isOverdue = dueDate < today
    
    if (isOverdue) {
      return {
        label: `Overdue (Due ${formatDate(fee.dueDate)})`,
        color: 'tag-red',
        canPay: true
      }
    } else {
      return {
        label: `Due ${formatDate(fee.dueDate)}`,
        color: 'tag-orange',
        canPay: true
      }
    }
  }

  const getPaymentMethodDisplay = (fee) => {
    if (fee.status === 'PAID' && fee.paymentMethod) {
      const methodMap = {
        'UPI': '✓ UPI',
        'NET_BANKING': '✓ Net Banking',
        'CREDIT_CARD': '✓ Credit Card',
        'DEBIT_CARD': '✓ Debit Card',
        'CASH': '✓ Cash',
        'CHEQUE': '✓ Cheque',
        'NEFT': '✓ NEFT/RTGS'
      }
      return methodMap[fee.paymentMethod] || `✓ ${fee.paymentMethod}`
    }
    return 'Pending Settlement'
  }

  // Calculate summary statistics
  const totalAnnual = feePayments.reduce((sum, fee) => sum + parseFloat(fee.amount), 0)
  const totalPaid = feePayments
    .filter(fee => fee.status === 'PAID')
    .reduce((sum, fee) => sum + parseFloat(fee.amount), 0)
  const totalOutstanding = feePayments
    .filter(fee => fee.status === 'PENDING')
    .reduce((sum, fee) => sum + parseFloat(fee.amount), 0)
  const paidPercentage = totalAnnual > 0 ? (totalPaid / totalAnnual) * 100 : 0

  // Get next pending payment
  const nextPending = feePayments
    .filter(fee => fee.status === 'PENDING')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0]

  // Filter by search query
  const filteredPayments = feePayments.filter(fee => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      fee.id.toLowerCase().includes(query) ||
      fee.term.toLowerCase().includes(query) ||
      fee.academicYear.toLowerCase().includes(query) ||
      (fee.remarks && fee.remarks.toLowerCase().includes(query))
    )
  })

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 16, color: 'var(--text-muted)' }}>Loading fee payments...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 16, color: 'var(--red)', marginBottom: 10 }}>{error}</div>
        <button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="breadcrumb mb-8">
        <a href="#">Operations & Fees</a>
        <span>›</span>
        <span>Fee Payment & Invoices</span>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-12 mb-24">
        <div>
          <h1 className="page-title">Academic Fee Management & Official Invoices</h1>
          <p className="page-subtitle">
            Review term installments, online fee settlement, and detailed fee ledger for{' '}
            <strong>
              {selectedStudent 
                ? `${selectedStudent.name} (Grade ${selectedStudent.grade}–${selectedStudent.section}${selectedStudent.rollNumber ? ` • Roll ${selectedStudent.rollNumber}` : ''})`
                : 'your child'
              }
            </strong>.
          </p>
        </div>
        <div className="flex gap-10">
          <button className="btn btn-secondary btn-sm">
            <Download size={14} /> Download Statement
          </button>
          <button className="btn btn-secondary btn-sm">Fee Helpdesk</button>
        </div>
      </div>

      {/* Fee Summary */}
      <div className="grid grid-4 mb-20">
        {[
          { 
            label: 'TOTAL ANNUAL FEE', 
            value: formatCurrency(totalAnnual), 
            sub: `Academic Year (${feePayments.length} installments)`, 
            color: 'var(--text-primary)', 
            icon: '🏫' 
          },
          { 
            label: 'CLEARED AMOUNT', 
            value: formatCurrency(totalPaid), 
            sub: 'Verified in Ledger',
            pct: paidPercentage, 
            color: 'var(--primary)', 
            icon: '✅' 
          },
          { 
            label: 'OUTSTANDING BALANCE', 
            value: formatCurrency(totalOutstanding), 
            sub: nextPending ? `Next due: ${formatDate(nextPending.dueDate)}` : 'All cleared',
            dueTag: totalOutstanding > 0, 
            color: totalOutstanding > 0 ? 'var(--red)' : 'var(--primary)', 
            icon: totalOutstanding > 0 ? '⚠' : '✓' 
          },
          { 
            label: 'PAYMENT RECORDS', 
            value: feePayments.filter(f => f.status === 'PAID').length, 
            sub: `of ${feePayments.length} total`,
            color: '#8b5cf6', 
            icon: '📋' 
          },
        ].map((s, i) => (
          <div key={i} className="stat-card" style={{ borderTop: `3px solid ${s.color}` }}>
            <div className="stat-label">{s.icon} {s.label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</div>
            {s.pct !== undefined && s.pct > 0 && (
              <div className="progress-bar" style={{ marginTop: 6 }}>
                <div className="progress-fill green" style={{ width: `${s.pct}%` }}></div>
              </div>
            )}
            {s.dueTag && (
              <span className="tag tag-red" style={{ fontSize: 10, marginTop: 6, display: 'inline-block' }}>
                ● Due Soon
              </span>
            )}
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Payment Gateway - Only show if there are pending payments */}
      {nextPending && (
        <div className="two-col mb-20">
          <div className="card">
            <div className="card-header">
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                  ● NEXT PAYMENT DUE
                </div>
                <div className="card-title">Fee Payment Gateway</div>
              </div>
            </div>
            <div className="card-body" style={{ padding: '16px' }}>
              <div style={{ marginBottom: 16, padding: '12px', background: 'var(--border-light)', borderRadius: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  PAYMENT DETAILS
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>
                  {nextPending.term} - {nextPending.academicYear}
                </div>
                {nextPending.remarks && (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {nextPending.remarks}
                  </div>
                )}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  Due: {formatDate(nextPending.dueDate)}
                </div>
              </div>

              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                  Payable Amount
                </div>
                <div style={{ fontSize: 36, fontWeight: 900, color: 'var(--text-primary)' }}>
                  {formatCurrency(nextPending.amount)}
                </div>
              </div>

              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                SELECT PAYMENT METHOD
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                {[
                  { id: 'upi', label: 'Instant UPI', sub: '0% Surcharge' },
                  { id: 'netbanking', label: 'Net Banking', sub: 'All Banks' },
                  { id: 'card', label: 'Debit/Credit', sub: 'Visa/Mastercard' },
                  { id: 'neft', label: 'NEFT/RTGS', sub: 'Bank Transfer' },
                ].map(p => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPayment(p.id)}
                    style={{ 
                      padding: '8px', 
                      borderRadius: 8, 
                      border: `2px solid ${selectedPayment === p.id ? 'var(--primary)' : 'var(--border)'}`, 
                      background: selectedPayment === p.id ? 'var(--primary-lighter)' : 'white', 
                      cursor: 'pointer', 
                      textAlign: 'center' 
                    }}
                  >
                    <div style={{ 
                      fontWeight: 700, 
                      fontSize: 13, 
                      color: selectedPayment === p.id ? 'var(--primary)' : 'var(--text-primary)' 
                    }}>
                      {p.label}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {p.sub}
                    </div>
                  </div>
                ))}
              </div>

              {selectedPayment === 'upi' && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                    {['GPay', 'PhonePe', 'Paytm'].map((app, i) => (
                      <button 
                        key={i} 
                        className="btn btn-secondary btn-sm" 
                        style={{ flex: 1, justifyContent: 'center', fontSize: 11 }}
                      >
                        {app}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input 
                      className="form-input" 
                      placeholder="Enter UPI ID" 
                      style={{ flex: 1 }} 
                    />
                    <button className="btn btn-secondary btn-sm">Generate QR</button>
                  </div>
                  <div style={{ 
                    fontSize: 12, 
                    color: 'var(--text-muted)', 
                    marginTop: 6, 
                    textAlign: 'center' 
                  }}>
                    Zero transaction fees. Payment reflects within 60 seconds.
                  </div>
                </div>
              )}

              <button 
                className="btn btn-primary" 
                style={{ 
                  width: '100%', 
                  justifyContent: 'center', 
                  padding: '12px', 
                  fontSize: 16, 
                  fontWeight: 800 
                }}
              >
                🔒 Proceed to Pay {formatCurrency(nextPending.amount)} →
              </button>

              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                gap: 16, 
                marginTop: 10, 
                fontSize: 11, 
                color: 'var(--text-muted)',
                flexWrap: 'wrap'
              }}>
                <span>256-bit SSL Encryption</span>
                <span>•</span>
                <span>PCI-DSS Compliant</span>
                <span>•</span>
                <span>Instant Receipt</span>
              </div>
            </div>
          </div>

          {/* Fee Breakdown */}
          <div className="card">
            <div className="card-header">
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                  PAYMENT INFORMATION
                </div>
                <div className="card-title">{nextPending.term}</div>
                <div className="card-subtitle">{nextPending.academicYear}</div>
              </div>
            </div>
            <div className="card-body" style={{ padding: '14px 16px' }}>
              <div className="fee-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Total Amount Due</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {nextPending.remarks || 'Fee payment for the term'}
                  </div>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>
                  {formatCurrency(nextPending.amount)}
                </div>
              </div>

              <div style={{ 
                borderTop: '2px solid var(--primary)', 
                paddingTop: 12, 
                marginTop: 12, 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center' 
              }}>
                <span style={{ fontWeight: 800, fontSize: 16 }}>Net Payable</span>
                <span style={{ fontWeight: 900, fontSize: 18, color: 'var(--primary)' }}>
                  {formatCurrency(nextPending.amount)}
                </span>
              </div>

              <div style={{ 
                marginTop: 12, 
                padding: '10px 12px', 
                background: new Date(nextPending.dueDate) < new Date() ? 'var(--red-light)' : 'var(--orange-light)', 
                border: `1px solid ${new Date(nextPending.dueDate) < new Date() ? '#fecaca' : '#fed7aa'}`, 
                borderRadius: 8, 
                fontSize: 12.5, 
                color: new Date(nextPending.dueDate) < new Date() ? 'var(--red)' : 'var(--orange)' 
              }}>
                <strong>Due Date:</strong> {formatDate(nextPending.dueDate)}
                {new Date(nextPending.dueDate) < new Date() && (
                  <div style={{ marginTop: 4, fontSize: 11.5 }}>
                    This payment is overdue. Please pay at the earliest to avoid late fees.
                  </div>
                )}
              </div>

              {nextPending.transactionId && (
                <div style={{ 
                  marginTop: 12, 
                  padding: '8px 12px', 
                  background: 'var(--border-light)', 
                  borderRadius: 6, 
                  fontSize: 11 
                }}>
                  <strong>Transaction ID:</strong> {nextPending.transactionId}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invoice Table */}
      <div className="card mb-20">
        <div className="card-header">
          <div>
            <div className="card-title">Fee Payment Records</div>
            <div className="card-subtitle">Complete transaction history and invoices</div>
          </div>
          <div className="flex gap-10">
            <div style={{ position: 'relative' }}>
              <Search 
                size={14} 
                style={{ 
                  position: 'absolute', 
                  left: 10, 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--text-muted)' 
                }} 
              />
              <input 
                className="form-input" 
                style={{ paddingLeft: 32, paddingRight: 8 }} 
                placeholder="Search payments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>PAYMENT ID</th>
                <th>TERM / YEAR</th>
                <th>DUE DATE</th>
                <th>AMOUNT</th>
                <th>PAYMENT METHOD</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                    {searchQuery ? 'No payments found matching your search' : 'No fee payments found'}
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => {
                  const statusInfo = getStatusInfo(payment)
                  return (
                    <tr key={payment.id}>
                      <td style={{ fontWeight: 700, fontSize: 13, color: 'var(--primary)' }}>
                        {payment.id.substring(0, 13)}...
                      </td>
                      <td>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {payment.term}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {payment.academicYear}
                        </div>
                        {payment.remarks && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            {payment.remarks}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: 13 }}>{formatDate(payment.dueDate)}</td>
                      <td style={{ fontWeight: 800, fontSize: 15 }}>
                        {formatCurrency(payment.amount)}
                      </td>
                      <td style={{ fontSize: 13 }}>{getPaymentMethodDisplay(payment)}</td>
                      <td>
                        <span className={`tag ${statusInfo.color}`} style={{ fontSize: 11 }}>
                          ● {statusInfo.label}
                        </span>
                        {payment.paymentDate && (
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            Paid: {formatDate(payment.paymentDate)}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-6">
                          {statusInfo.canPay ? (
                            <button className="btn btn-primary btn-xs">Pay Now</button>
                          ) : (
                            <>
                              <button className="btn btn-secondary btn-xs" title="Download Receipt">
                                ⬇
                              </button>
                              {payment.receiptNumber && (
                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                                  #{payment.receiptNumber}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Helpdesk */}
      <div className="grid grid-2">
        <div className="card" style={{ background: 'var(--border-light)' }}>
          <div className="card-body" style={{ padding: '16px 20px' }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              Fee Helpdesk & Support
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Have questions regarding payments, refunds, or need assistance? Contact the {schoolName} Finance Office.
            </div>
            <div className="flex gap-12 flex-wrap">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                  Email:
                </div>
                <div style={{ fontSize: 13, color: 'var(--blue)', fontWeight: 600 }}>
                  accounts{schoolEmailDomain}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                  Office Hours
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>MON–FRI 9:00 AM – 4:00 PM</div>
              </div>
            </div>
          </div>
        </div>
        <div className="card" style={{ background: 'var(--blue-light)', border: '1.5px solid #bfdbfe' }}>
          <div className="card-body" style={{ padding: '16px 20px' }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4, color: 'var(--blue)' }}>
              Payment Issues?
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              If you've made a payment and it's not reflected, please provide your transaction reference number.
            </div>
            <button className="btn btn-primary btn-sm">Raise Payment Query</button>
            <button className="btn btn-secondary btn-sm" style={{ marginLeft: 8 }}>View FAQs</button>
          </div>
        </div>
      </div>
    </div>
  )
}
