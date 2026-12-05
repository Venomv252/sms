import React, { useState, useEffect } from "react";
import { AlertCircle, DollarSign } from "lucide-react";
import { apiGet } from "../api.js";
import { Modal } from "../Layout.jsx";

export default function FeeManagement({ showToast }) {
  const [payModal, setPayModal] = useState(false);
  const [payMethod, setPayMethod] = useState("upi");
  const [queryModal, setQueryModal] = useState(false);
  const [fees, setFees] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFee, setSelectedFee] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const studentRes = await apiGet("/students/me");
        const studentData = studentRes.data || studentRes;
        
        setFees(studentData.fees || []);
        setStudent(studentData);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load fee data:", err);
        setError(err.message || "Failed to load fee data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "60px 0", textAlign: "center", color: "#999" }}>
          <div className="spinner" style={{ margin: "0 auto 16px" }}></div>
          <p>Loading fee information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="breadcrumb">ADMINISTRATION & ACCOUNTS • STUDENT FEE LEDGER</div>
        <h1 className="page-title">Fee Management & Official Receipts</h1>
        <div style={{ padding: "60px 0", textAlign: "center" }}>
          <AlertCircle size={48} style={{ color: "#e74c3c", marginBottom: "16px" }} />
          <p style={{ color: "#666", marginBottom: "16px" }}>{error}</p>
          <button className="green-button btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const studentName = student?.user 
    ? `${student.user.firstName} ${student.user.lastName}`
    : "Student";
  
  const schoolName = student?.school?.name || "School";
  const gradeSection = student 
    ? `Grade ${student.grade}-${student.section}`
    : "Your Class";

  // Calculate totals
  const totalAnnual = fees.reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
  const totalPaid = fees
    .filter(f => f.status === "PAID")
    .reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
  const totalPending = fees
    .filter(f => f.status === "PENDING" || f.status === "OVERDUE")
    .reduce((sum, f) => sum + parseFloat(f.amount || 0), 0);
  const overdueCount = fees.filter(f => f.status === "OVERDUE").length;

  // Format amount in Rupees
  const formatAmount = (amount) => {
    return `₹${parseFloat(amount).toLocaleString('en-IN')}`;
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Get status color
  const getStatusColor = (status) => {
    switch(status) {
      case "PAID": return "green";
      case "PENDING": return "orange";
      case "OVERDUE": return "red";
      case "PARTIAL": return "orange";
      default: return "";
    }
  };

  // Find next pending fee
  const nextDue = fees.find(f => f.status === "PENDING" || f.status === "OVERDUE");

  // Sort fees by due date (newest first)
  const sortedFees = [...fees].sort((a, b) => {
    return new Date(b.dueDate) - new Date(a.dueDate);
  });

  return (
    <div className="page-container">
      <div className="breadcrumb">ADMINISTRATION & ACCOUNTS &nbsp;›&nbsp; STUDENT FEE LEDGER</div>
      <div className="page-header-row" style={{ flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 className="page-title">Fee Management &<br />Official Receipts</h1>
          <p className="page-subtitle">
            Fee payments and receipts for {studentName} • {gradeSection} • AY {new Date().getFullYear()}–{new Date().getFullYear() + 1}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {nextDue && (
            <button 
              className="green-button btn" 
              onClick={() => {setSelectedFee(nextDue); setPayModal(true);}}
            >
              💳 Pay Outstanding Dues
            </button>
          )}
          <button 
            className="outline-btn btn" 
            onClick={() => showToast("Downloading statement PDF...")}
          >
            ⬇ Download Statement
          </button>
        </div>
      </div>

      {fees.length === 0 ? (
        <div style={{padding:"60px 20px",textAlign:"center",color:"#999"}}>
          <DollarSign size={48} style={{opacity:0.3,marginBottom:"16px"}} />
          <p>No fee records available</p>
        </div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="fee-stats-grid">
            <div className="fee-stat">
              <div className="fee-stat-label">TOTAL ANNUAL FEE</div>
              <div className="fee-stat-value">{formatAmount(totalAnnual)}</div>
              <div style={{ fontSize: 11, color: "#087f5b", marginTop: 6 }}>
                AY {new Date().getFullYear()}–{new Date().getFullYear() + 1}
              </div>
              <div style={{ fontSize: 11, color: "#777", marginTop: 3 }}>
                {fees.length} Installment{fees.length !== 1 ? 's' : ''}
              </div>
            </div>
            <div className="fee-stat green">
              <div className="fee-stat-label" style={{ color: "#9de8cf" }}>TOTAL AMOUNT PAID</div>
              <div className="fee-stat-value">{formatAmount(totalPaid)}</div>
              <div style={{ fontSize: 11, color: "#9de8cf", marginTop: 6 }}>
                ● {fees.filter(f => f.status === "PAID").length} payments cleared
              </div>
            </div>
            <div className={`fee-stat ${totalPending > 0 ? "orange" : ""}`}>
              <div className="fee-stat-label">{totalPending > 0 ? "PENDING DUE" : "ALL CLEARED"}</div>
              <div className="fee-stat-value">{formatAmount(totalPending)}</div>
              {nextDue && (
                <div style={{ fontSize: 11, color: "#e67700", marginTop: 6 }}>
                  Due {formatDate(nextDue.dueDate)}
                </div>
              )}
            </div>
            <div className="fee-stat">
              <div className="fee-stat-label">STANDING</div>
              <div className="fee-stat-value green-text" style={{ fontSize: 22 }}>
                {overdueCount === 0 ? "Good Standing" : "Overdue"}
              </div>
              <div style={{ marginTop: 8 }}>
                <span className={`badge-chip ${overdueCount === 0 ? "green" : "red"}`} style={{ fontSize: 11 }}>
                  {overdueCount === 0 ? "No Penalties" : `${overdueCount} Overdue`}
                </span>
              </div>
            </div>
          </div>

          <div className="fee-layout">
            {/* Left */}
            <div>
              {/* Installment Schedule */}
              <div className="panel" style={{ marginBottom: 18 }}>
                <div className="panel-heading compact">
                  <div>
                    <h2>Fee Payment Schedule & Ledger</h2>
                    <p>Academic year fee installments and payment status</p>
                  </div>
                  <span className="badge-chip" style={{ fontSize: 11 }}>
                    {fees.length} Record{fees.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                  {sortedFees.map((fee) => {
                    const isPaid = fee.status === "PAID";
                    const isOverdue = fee.status === "OVERDUE";
                    
                    return (
                      <div key={fee.id} className={`fee-installment ${isPaid ? "paid" : "due"}`}>
                        <div className="fee-inst-icon">
                          {isPaid ? "✅" : isOverdue ? "⚠️" : "📅"}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                            <strong style={{ fontSize: 14 }}>
                              {fee.term} - {fee.academicYear}
                            </strong>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              <strong style={{ fontSize: 18 }}>{formatAmount(fee.amount)}</strong>
                              <span className={`badge-chip ${getStatusColor(fee.status)}`}>
                                {fee.status}
                              </span>
                            </div>
                          </div>
                          {isPaid && fee.paymentDate && (
                            <p style={{ fontSize: 12, color: "#777", marginTop: 4 }}>
                              Paid on {formatDate(fee.paymentDate)}
                            </p>
                          )}
                          {!isPaid && (
                            <p style={{ fontSize: 12, color: isOverdue ? "#d63333" : "#777", marginTop: 4 }}>
                              Due Date: {formatDate(fee.dueDate)}
                            </p>
                          )}
                          {fee.transactionId && (
                            <p style={{ fontSize: 12, color: "#777" }}>
                              Txn: {fee.transactionId}
                            </p>
                          )}
                          {fee.receiptNumber && (
                            <p style={{ fontSize: 12, color: "#777" }}>
                              Receipt: {fee.receiptNumber}
                            </p>
                          )}
                          {fee.paymentMethod && (
                            <p style={{ fontSize: 12, color: "#555" }}>
                              Method: {fee.paymentMethod}
                            </p>
                          )}
                          {fee.remarks && (
                            <p style={{ fontSize: 11, color: "#999", marginTop: 4 }}>
                              {fee.remarks}
                            </p>
                          )}
                        </div>
                        <div>
                          {isPaid && fee.receiptNumber ? (
                            <button 
                              className="outline-btn btn" 
                              style={{ fontSize: 12 }} 
                              onClick={() => showToast(`Downloading receipt ${fee.receiptNumber}...`)}
                            >
                              📄 Receipt
                            </button>
                          ) : (
                            <button 
                              className="green-button btn" 
                              style={{ fontSize: 12 }} 
                              onClick={() => {setSelectedFee(fee); setPayModal(true);}}
                            >
                              💳 Pay Now
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Receipts Table */}
              {fees.filter(f => f.status === "PAID" && f.receiptNumber).length > 0 && (
                <div className="panel">
                  <div className="panel-heading compact">
                    <div>
                      <h2>Official Receipts & Transaction Records</h2>
                      <p>Authenticated payment records with transaction details</p>
                    </div>
                    <span style={{ fontSize: 11, color: "#777" }}>{schoolName}</span>
                  </div>
                  <div className="results-table-wrap" style={{ marginTop: 16 }}>
                    <table className="report-table">
                      <thead>
                        <tr>
                          <th>RECEIPT #</th>
                          <th>DATE</th>
                          <th>DESCRIPTION</th>
                          <th>AMOUNT</th>
                          <th>METHOD</th>
                          <th>ACTION</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fees
                          .filter(f => f.status === "PAID" && f.receiptNumber)
                          .map((f) => (
                            <tr key={f.id}>
                              <td>
                                <strong style={{ fontSize: 12, color: "var(--green)" }}>
                                  {f.receiptNumber}
                                </strong>
                                <br />
                                {f.transactionId && (
                                  <span style={{ fontSize: 10, color: "#aaa" }}>
                                    {f.transactionId}
                                  </span>
                                )}
                              </td>
                              <td style={{ fontSize: 12 }}>{formatDate(f.paymentDate)}</td>
                              <td style={{ fontSize: 12 }}>
                                {f.term} - {f.academicYear}
                              </td>
                              <td><strong>{formatAmount(f.amount)}</strong></td>
                              <td>
                                <span className="badge-chip" style={{ fontSize: 10 }}>
                                  {f.paymentMethod || "N/A"}
                                </span>
                              </td>
                              <td>
                                <button 
                                  className="outline-btn btn" 
                                  style={{ fontSize: 11, padding: "5px 10px" }} 
                                  onClick={() => showToast(`Downloading ${f.receiptNumber}...`)}
                                >
                                  📄 PDF
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Right */}
            <div>
              {/* Online Payment Panel */}
              {nextDue && (
                <div className="panel" style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <h3 style={{ fontSize: 14 }}>💳 Online Payment</h3>
                    <span className="badge-chip green" style={{ fontSize: 10 }}>Secure</span>
                  </div>
                  <div style={{ background: "#f8fff8", border: "1px solid #c8ecd8", borderRadius: 10, padding: "10px 14px", marginBottom: 14 }}>
                    <div style={{ fontSize: 11, color: "#777", marginBottom: 4 }}>NEXT DUE</div>
                    <strong style={{ fontSize: 14 }}>{nextDue.term}</strong>
                    <div style={{ fontSize: 12, color: "#777" }}>
                      Due Date: {formatDate(nextDue.dueDate)}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: "var(--green)", marginTop: 6 }}>
                      {formatAmount(nextDue.amount)}
                    </div>
                  </div>

                  <div style={{ fontSize: 12, fontWeight: 700, color: "#555", marginBottom: 10 }}>
                    SELECT PAYMENT METHOD
                  </div>
                  {[
                    { id: "upi", icon: "📱", label: "UPI", sub: "GPay, PhonePe, Paytm" },
                    { id: "netbanking", icon: "🏦", label: "Net Banking", sub: "All major banks" },
                    { id: "card", icon: "💳", label: "Card", sub: "Debit/Credit cards" },
                  ].map(m => (
                    <div key={m.id}
                      className={`pay-method-row ${payMethod === m.id ? "selected" : ""}`}
                      onClick={() => setPayMethod(m.id)}
                    >
                      <span style={{ fontSize: 22 }}>{m.icon}</span>
                      <div style={{ flex: 1 }}>
                        <strong style={{ fontSize: 13 }}>{m.label}</strong>
                        <p style={{ fontSize: 11, color: "#777" }}>{m.sub}</p>
                      </div>
                      <div className={`pay-radio ${payMethod === m.id ? "active" : ""}`}></div>
                    </div>
                  ))}

                  <button 
                    className="green-button btn" 
                    style={{ width: "100%", justifyContent: "center", marginTop: 14, fontSize: 14 }} 
                    onClick={() => {setSelectedFee(nextDue); setPayModal(true);}}
                  >
                    💳 Proceed to Pay
                  </button>
                </div>
              )}

              {/* Statistics */}
              <div className="panel" style={{ marginBottom: 14 }}>
                <h3 style={{ fontSize: 13, marginBottom: 12 }}>📊 Payment Statistics</h3>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  marginBottom: 12
                }}>
                  <div style={{
                    background: "#f8f9fa",
                    padding: "12px",
                    borderRadius: 8,
                    textAlign: "center"
                  }}>
                    <strong style={{
                      display: "block",
                      fontSize: 20,
                      color: "#087f5b",
                      marginBottom: 4
                    }}>
                      {fees.filter(f => f.status === "PAID").length}
                    </strong>
                    <span style={{ fontSize: 11, color: "#777" }}>Paid</span>
                  </div>
                  <div style={{
                    background: "#f8f9fa",
                    padding: "12px",
                    borderRadius: 8,
                    textAlign: "center"
                  }}>
                    <strong style={{
                      display: "block",
                      fontSize: 20,
                      color: "#e67700",
                      marginBottom: 4
                    }}>
                      {fees.filter(f => f.status === "PENDING" || f.status === "OVERDUE").length}
                    </strong>
                    <span style={{ fontSize: 11, color: "#777" }}>Pending</span>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="panel">
                <h3 style={{ fontSize: 13, marginBottom: 12 }}>🏢 Accounts Office</h3>
                <div style={{ fontSize: 12, color: "#555", lineHeight: 1.8 }}>
                  <div>📧 Email:</div>
                  <a 
                    href={`mailto:accounts@${schoolName.toLowerCase().replace(/\s+/g, '')}.edu`}
                    style={{ color: "var(--green)" }}
                  >
                    accounts@{schoolName.toLowerCase().replace(/\s+/g, '')}.edu
                  </a>
                  <div style={{ marginTop: 8 }}>⏰ Office Hours:</div>
                  <div>Mon – Fri: 9:00 AM – 4:00 PM</div>
                </div>
                <button 
                  className="outline-btn btn" 
                  style={{ marginTop: 14, width: "100%", justifyContent: "center" }} 
                  onClick={() => setQueryModal(true)}
                >
                  🎫 Raise Query
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Pay Modal */}
      {payModal && selectedFee && (
        <Modal title={`Pay Fee - ${selectedFee.term}`} onClose={() => {setPayModal(false); setSelectedFee(null);}}>
          <p className="modal-desc">
            You are paying <strong>{formatAmount(selectedFee.amount)}</strong> for {selectedFee.term} via{" "}
            <strong>{payMethod === "upi" ? "UPI" : payMethod === "netbanking" ? "Net Banking" : "Card"}</strong>.
          </p>
          {payMethod === "upi" && (
            <div>
              <label className="field-label">UPI ID</label>
              <input className="modal-input" placeholder="yourname@upi" />
            </div>
          )}
          {payMethod === "netbanking" && (
            <div>
              <label className="field-label">Select Bank</label>
              <select className="modal-input">
                {["HDFC Bank", "SBI", "ICICI Bank", "Axis Bank"].map(b => <option key={b}>{b}</option>)}
              </select>
            </div>
          )}
          {payMethod === "card" && (
            <div>
              <label className="field-label">Card Number</label>
              <input className="modal-input" placeholder="XXXX XXXX XXXX XXXX" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                <div><label className="field-label">Expiry</label><input className="modal-input" placeholder="MM/YY" /></div>
                <div><label className="field-label">CVV</label><input className="modal-input" placeholder="•••" type="password" /></div>
              </div>
            </div>
          )}
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={() => {setPayModal(false); setSelectedFee(null);}}>Cancel</button>
            <button 
              className="modal-btn-primary" 
              onClick={() => { 
                setPayModal(false); 
                setSelectedFee(null);
                showToast(`✓ Payment of ${formatAmount(selectedFee.amount)} initiated!`); 
              }}
            >
              💳 Pay {formatAmount(selectedFee.amount)}
            </button>
          </div>
        </Modal>
      )}

      {/* Query Modal */}
      {queryModal && (
        <Modal title="Raise Fee Query" onClose={() => setQueryModal(false)}>
          <p className="modal-desc">Submit a fee-related query. Response within 24 business hours.</p>
          <label className="field-label">Query Type</label>
          <select className="modal-input">
            <option>Receipt not received</option>
            <option>Payment not reflected</option>
            <option>Fee structure clarification</option>
            <option>Other</option>
          </select>
          <label className="field-label">Description</label>
          <textarea className="modal-textarea" placeholder="Describe your query..." />
          <div className="modal-actions">
            <button className="modal-btn-secondary" onClick={() => setQueryModal(false)}>Cancel</button>
            <button 
              className="modal-btn-primary" 
              onClick={() => { 
                setQueryModal(false); 
                showToast("✓ Query submitted!"); 
              }}
            >
              Submit Query
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
