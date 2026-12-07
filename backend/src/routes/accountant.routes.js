import { Router } from "express";
import { auth, allowRoles } from "../middleware/auth.js";
import prisma from "../config/prisma.js";

const router = Router();

// All routes require authentication and ACCOUNTANT role
router.use(auth);
router.use(allowRoles("ACCOUNTANT"));

/**
 * GET /api/accountant/bills
 * Get all bills (vendor bills, utilities, expenses)
 * This is a placeholder until proper Bill model is added to schema
 */
router.get("/bills", async (req, res, next) => {
  try {
    // For now, return empty array as Bill model doesn't exist yet
    // TODO: Add Bill model to Prisma schema and implement proper bill tracking
    return res.json({
      status: "success",
      data: []
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/invoices
 * Get all invoices
 */
router.get("/invoices", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { type = "all" } = req.query;

    const where = { schoolId };

    // Filter by invoice type
    if (type !== "all") {
      const typeMap = {
        bill: "BILL_PAYMENT",
        salary: "SALARY_PAYMENT",
        fee: "FEE_RECEIPT",
        other: "OTHER"
      };
      if (typeMap[type]) {
        where.type = typeMap[type];
      }
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        items: true
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 100 // Limit to last 100
    });

    // Fetch school information
    const school = schoolId ? await prisma.school.findUnique({
      where: { id: schoolId },
      select: { name: true, address: true, code: true }
    }) : null;

    const formattedInvoices = invoices.map(invoice => ({
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      type: invoice.type.toLowerCase().replace('_', '-'),
      clientName: invoice.clientName,
      description: invoice.description,
      amount: Number(invoice.totalAmount),
      subtotal: Number(invoice.subtotal),
      taxAmount: Number(invoice.taxAmount),
      discountAmount: Number(invoice.discountAmount),
      status: invoice.status,
      date: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      paidDate: invoice.paidDate,
      paymentMethod: invoice.paymentMethod,
      transactionId: invoice.transactionId,
      items: invoice.items.map(item => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        amount: Number(item.amount)
      })),
      createdAt: invoice.createdAt
    }));

    return res.json({
      status: "success",
      data: formattedInvoices,
      school: school ? {
        name: school.name,
        address: school.address,
        code: school.code
      } : null
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accountant/invoices
 * Create a new invoice
 */
router.post("/invoices", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const {
      type,
      clientName,
      clientEmail,
      clientPhone,
      clientAddress,
      description,
      notes,
      items,
      taxAmount,
      discountAmount,
      invoiceDate,
      dueDate,
      status,
      paymentMethod,
      transactionId,
      paymentReference,
      relatedFeeId,
      relatedEmployeeId
    } = req.body;

    // Validate required fields
    if (!type || !clientName || !description || !items || items.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "Type, client name, description, and at least one item are required"
      });
    }

    // Validate invoice type
    const validTypes = ["BILL_PAYMENT", "SALARY_PAYMENT", "FEE_RECEIPT", "OTHER"];
    const typeUpper = type.toUpperCase().replace('-', '_');
    if (!validTypes.includes(typeUpper)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid invoice type"
      });
    }

    // Validate and calculate amounts
    let calculatedSubtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      if (!item.description || !item.quantity || !item.unitPrice) {
        return res.status(400).json({
          status: "error",
          message: "Each item must have description, quantity, and unit price"
        });
      }

      const quantity = parseInt(item.quantity);
      const unitPrice = parseFloat(item.unitPrice);

      if (quantity <= 0 || unitPrice < 0) {
        return res.status(400).json({
          status: "error",
          message: "Quantity must be positive and unit price cannot be negative"
        });
      }

      const amount = quantity * unitPrice;
      calculatedSubtotal += amount;

      validatedItems.push({
        description: item.description,
        quantity,
        unitPrice,
        amount
      });
    }

    const tax = parseFloat(taxAmount || 0);
    const discount = parseFloat(discountAmount || 0);
    const totalAmount = calculatedSubtotal + tax - discount;

    if (totalAmount < 0) {
      return res.status(400).json({
        status: "error",
        message: "Total amount cannot be negative"
      });
    }

    // Generate invoice number: INV-YYYYMMDD-XXXX
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
    
    // Get count of invoices created today for this school
    const todayStart = new Date(today.setHours(0, 0, 0, 0));
    const todayEnd = new Date(today.setHours(23, 59, 59, 999));
    
    const todayCount = await prisma.invoice.count({
      where: {
        schoolId,
        createdAt: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    });

    const sequence = String(todayCount + 1).padStart(4, '0');
    const invoiceNumber = `INV-${dateStr}-${sequence}`;

    // Create invoice with items in a transaction
    const invoice = await prisma.$transaction(async (tx) => {
      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          type: typeUpper,
          status: status || "ISSUED",
          schoolId,
          clientName,
          clientEmail: clientEmail || null,
          clientPhone: clientPhone || null,
          clientAddress: clientAddress || null,
          description,
          notes: notes || null,
          subtotal: calculatedSubtotal,
          taxAmount: tax,
          discountAmount: discount,
          totalAmount,
          invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
          dueDate: dueDate ? new Date(dueDate) : null,
          paymentMethod: paymentMethod || null,
          transactionId: transactionId || null,
          paymentReference: paymentReference || null,
          relatedFeeId: relatedFeeId || null,
          relatedEmployeeId: relatedEmployeeId || null,
          createdBy: userId,
          issuedBy: status === "ISSUED" ? userId : null,
          items: {
            create: validatedItems
          }
        },
        include: {
          items: true
        }
      });

      return newInvoice;
    });

    return res.status(201).json({
      status: "success",
      message: "Invoice created successfully",
      data: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        type: invoice.type,
        clientName: invoice.clientName,
        totalAmount: Number(invoice.totalAmount),
        status: invoice.status,
        invoiceDate: invoice.invoiceDate,
        items: invoice.items.map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          amount: Number(item.amount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/invoices/:id
 * Get a single invoice by ID
 */
router.get("/invoices/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        schoolId
      },
      include: {
        items: true
      }
    });

    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found"
      });
    }

    // Fetch school information
    const school = schoolId ? await prisma.school.findUnique({
      where: { id: schoolId },
      select: { name: true, address: true, code: true }
    }) : null;

    return res.json({
      status: "success",
      data: {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        type: invoice.type,
        status: invoice.status,
        clientName: invoice.clientName,
        clientEmail: invoice.clientEmail,
        clientPhone: invoice.clientPhone,
        clientAddress: invoice.clientAddress,
        description: invoice.description,
        notes: invoice.notes,
        subtotal: Number(invoice.subtotal),
        taxAmount: Number(invoice.taxAmount),
        discountAmount: Number(invoice.discountAmount),
        totalAmount: Number(invoice.totalAmount),
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        paidDate: invoice.paidDate,
        paymentMethod: invoice.paymentMethod,
        transactionId: invoice.transactionId,
        paymentReference: invoice.paymentReference,
        items: invoice.items.map(item => ({
          id: item.id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          amount: Number(item.amount)
        })),
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt
      },
      school: school ? {
        name: school.name,
        address: school.address,
        code: school.code
      } : null
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/accountant/invoices/:id
 * Update invoice (mark as paid, cancel, etc.)
 */
router.patch("/invoices/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const { id } = req.params;
    const {
      status,
      paidDate,
      paymentMethod,
      transactionId,
      paymentReference,
      cancelReason,
      notes
    } = req.body;

    // Verify invoice belongs to this school
    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        schoolId
      }
    });

    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found"
      });
    }

    // Prepare update data
    const updateData = {};

    if (status) {
      const validStatuses = ["DRAFT", "ISSUED", "PAID", "OVERDUE", "CANCELLED"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          status: "error",
          message: "Invalid status"
        });
      }
      updateData.status = status;

      // Set additional fields based on status
      if (status === "PAID") {
        updateData.paidDate = paidDate ? new Date(paidDate) : new Date();
      } else if (status === "CANCELLED") {
        updateData.cancelledBy = userId;
        updateData.cancelReason = cancelReason || "Cancelled by accountant";
      }
    }

    if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod;
    if (transactionId !== undefined) updateData.transactionId = transactionId;
    if (paymentReference !== undefined) updateData.paymentReference = paymentReference;
    if (notes !== undefined) updateData.notes = notes;

    // Update invoice
    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: {
        items: true
      }
    });

    return res.json({
      status: "success",
      message: "Invoice updated successfully",
      data: {
        id: updatedInvoice.id,
        invoiceNumber: updatedInvoice.invoiceNumber,
        status: updatedInvoice.status,
        totalAmount: Number(updatedInvoice.totalAmount),
        paidDate: updatedInvoice.paidDate,
        paymentMethod: updatedInvoice.paymentMethod,
        transactionId: updatedInvoice.transactionId
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/accountant/invoices/:id
 * Delete an invoice (only if in DRAFT status)
 */
router.delete("/invoices/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    // Verify invoice belongs to this school
    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        schoolId
      }
    });

    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found"
      });
    }

    // Only allow deletion of draft invoices
    if (invoice.status !== "DRAFT") {
      return res.status(400).json({
        status: "error",
        message: "Only draft invoices can be deleted. Use cancel for issued invoices."
      });
    }

    // Delete invoice (cascade will delete items)
    await prisma.invoice.delete({
      where: { id }
    });

    return res.json({
      status: "success",
      message: "Invoice deleted successfully"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/invoices/:id/pdf
 * Get invoice as PDF (placeholder - would need PDF generation library)
 */
router.get("/invoices/:id/pdf", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: {
        id,
        schoolId
      },
      include: {
        items: true
      }
    });

    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found"
      });
    }

    // For now, return JSON with invoice data
    // In production, you would generate a PDF here
    return res.json({
      status: "success",
      message: "PDF generation not implemented yet. Use this data to generate PDF on frontend.",
      data: {
        invoice: {
          invoiceNumber: invoice.invoiceNumber,
          invoiceDate: invoice.invoiceDate,
          dueDate: invoice.dueDate,
          status: invoice.status
        },
        client: {
          name: invoice.clientName,
          email: invoice.clientEmail,
          phone: invoice.clientPhone,
          address: invoice.clientAddress
        },
        items: invoice.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          amount: Number(item.amount)
        })),
        summary: {
          subtotal: Number(invoice.subtotal),
          taxAmount: Number(invoice.taxAmount),
          discountAmount: Number(invoice.discountAmount),
          totalAmount: Number(invoice.totalAmount)
        },
        payment: {
          method: invoice.paymentMethod,
          transactionId: invoice.transactionId,
          paidDate: invoice.paidDate
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/overview
 * Get financial overview statistics
 */
router.get("/overview", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    // Get financial summary
    const [
      totalCollected,
      totalPending,
      totalOverdue,
      defaultersCount,
      recentTransactions,
      topDefaulters
    ] = await Promise.all([
      // Total collected
      prisma.feePayment.aggregate({
        where: {
          student: { user: { schoolId } },
          status: "PAID"
        },
        _sum: { amount: true }
      }),
      
      // Total pending
      prisma.feePayment.aggregate({
        where: {
          student: { user: { schoolId } },
          status: { in: ["PENDING", "PARTIAL"] }
        },
        _sum: { amount: true }
      }),
      
      // Total overdue
      prisma.feePayment.aggregate({
        where: {
          student: { user: { schoolId } },
          status: "OVERDUE"
        },
        _sum: { amount: true }
      }),
      
      // Count of students with pending fees
      prisma.student.count({
        where: {
          user: { schoolId },
          fees: {
            some: {
              status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }
            }
          }
        }
      }),
      
      // Recent transactions
      prisma.feePayment.findMany({
        where: {
          student: { user: { schoolId } },
          status: "PAID"
        },
        take: 5,
        orderBy: { paymentDate: "desc" },
        include: {
          student: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          }
        }
      }),
      
      // Top defaulters
      prisma.student.findMany({
        where: {
          user: { schoolId },
          fees: {
            some: {
              status: "OVERDUE"
            }
          }
        },
        take: 5,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true
            }
          },
          fees: {
            where: {
              status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }
            }
          }
        }
      })
    ]);

    return res.json({
      status: "success",
      data: {
        totalCollected: Number(totalCollected._sum.amount || 0),
        totalPending: Number(totalPending._sum.amount || 0),
        totalOverdue: Number(totalOverdue._sum.amount || 0),
        defaultersCount,
        recentTransactions: recentTransactions.map(txn => ({
          id: txn.id,
          studentName: `${txn.student.user.firstName} ${txn.student.user.lastName}`,
          amount: Number(txn.amount),
          paymentDate: txn.paymentDate
        })),
        topDefaulters: topDefaulters.map(student => {
          const totalPending = student.fees.reduce((sum, payment) => 
            sum + Number(payment.amount), 0
          );
          const oldestPayment = student.fees.sort((a, b) => 
            new Date(a.dueDate) - new Date(b.dueDate)
          )[0];
          const daysOverdue = oldestPayment 
            ? Math.floor((Date.now() - new Date(oldestPayment.dueDate)) / (1000 * 60 * 60 * 24))
            : 0;
            
          return {
            id: student.id,
            studentName: `${student.user.firstName} ${student.user.lastName}`,
            pending: totalPending,
            daysOverdue
          };
        }).sort((a, b) => b.pending - a.pending)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/students
 * Get students with fee status
 */
router.get("/students", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { status = "all" } = req.query;

    const where = { user: { schoolId } };
    
    if (status === "pending") {
      where.fees = {
        some: {
          status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }
        }
      };
    } else if (status === "paid") {
      where.fees = {
        every: {
          status: "PAID"
        }
      };
    }

    const students = await prisma.student.findMany({
      where,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        fees: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.json({
      status: "success",
      data: students.map(student => {
        const totalFee = student.fees.reduce((sum, p) => sum + Number(p.amount), 0);
        const paidAmount = student.fees
          .filter(p => p.status === "PAID")
          .reduce((sum, p) => sum + Number(p.amount), 0);
        const pendingAmount = totalFee - paidAmount;
        const isOverdue = student.fees.some(p => 
          p.status === "OVERDUE" || (p.dueDate && new Date(p.dueDate) < new Date())
        );

        return {
          id: student.id,
          name: `${student.user.firstName} ${student.user.lastName}`,
          rollNumber: student.rollNumber,
          class: `${student.grade}-${student.section}`,
          totalFee,
          paidAmount,
          pendingAmount,
          isOverdue
        };
      })
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/defaulters
 * Get fee defaulters
 */
router.get("/defaulters", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    const defaulters = await prisma.student.findMany({
      where: {
        user: { schoolId },
        fees: {
          some: {
            status: { in: ["OVERDUE", "PENDING", "PARTIAL"] },
            dueDate: {
              lt: new Date()
            }
          }
        }
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        fees: {
          where: {
            status: { in: ["OVERDUE", "PENDING", "PARTIAL"] }
          }
        },
        parentLinks: {
          include: {
            parent: {
              select: {
                id: true,
                email: true
              }
            }
          }
        }
      }
    });

    return res.json({
      status: "success",
      data: defaulters.map(student => {
        const totalPending = student.fees.reduce((sum, p) => sum + Number(p.amount), 0);
        const oldestPayment = student.fees.sort((a, b) => 
          new Date(a.dueDate) - new Date(b.dueDate)
        )[0];
        const daysOverdue = oldestPayment 
          ? Math.floor((Date.now() - new Date(oldestPayment.dueDate)) / (1000 * 60 * 60 * 24))
          : 0;

        return {
          id: student.id,
          studentName: `${student.user.firstName} ${student.user.lastName}`,
          rollNumber: student.rollNumber,
          class: `${student.grade}-${student.section}`,
          pendingAmount: totalPending,
          daysOverdue,
          parentEmail: student.parentLinks[0]?.parent?.email || null,
          parentPhone: student.parentPhone || null
        };
      }).sort((a, b) => b.pendingAmount - a.pendingAmount)
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accountant/students
 * Create a new student account
 */
router.post("/students", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const {
      firstName,
      lastName,
      email,
      username,
      temporaryPassword,
      rollNumber,
      grade,
      section,
      admissionNumber,
      dateOfBirth,
      address,
      phoneNumber,
      parentName,
      parentEmail,
      parentPhone,
      bloodGroup
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !username || !temporaryPassword || !rollNumber || !grade || !section || !admissionNumber || !dateOfBirth) {
      return res.status(400).json({
        status: "error",
        message: "Missing required fields"
      });
    }

    // Check if username exists
    const existingUser = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUser) {
      return res.status(400).json({
        status: "error",
        message: "Username already exists"
      });
    }

    // Check if roll number exists in this school
    const existingRoll = await prisma.student.findFirst({
      where: {
        rollNumber,
        user: { schoolId }
      }
    });

    if (existingRoll) {
      return res.status(400).json({
        status: "error",
        message: "Roll number already exists in this school"
      });
    }

    // Check if admission number exists
    const existingAdmission = await prisma.student.findUnique({
      where: { admissionNumber }
    });

    if (existingAdmission) {
      return res.status(400).json({
        status: "error",
        message: "Admission number already exists"
      });
    }

    // Hash password
    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    // Create user and student in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user
      const user = await tx.user.create({
        data: {
          firstName,
          lastName,
          email: email || null,
          username,
          password: hashedPassword,
          role: "STUDENT",
          schoolId
        }
      });

      // Create student
      const student = await tx.student.create({
        data: {
          userId: user.id,
          rollNumber,
          grade,
          section,
          admissionNumber,
          dateOfBirth: new Date(dateOfBirth),
          address: address || null,
          phoneNumber: phoneNumber || null,
          parentName: parentName || null,
          parentEmail: parentEmail || null,
          parentPhone: parentPhone || null,
          bloodGroup: bloodGroup || null
        }
      });

      return { user, student };
    });

    return res.status(201).json({
      status: "success",
      message: "Student account created successfully",
      data: {
        credentials: {
          username,
          password: temporaryPassword
        },
        student: {
          id: result.student.id,
          name: `${firstName} ${lastName}`,
          rollNumber,
          admissionNumber
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accountant/parents
 * Create a new parent account and link to student
 */
router.post("/parents", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const {
      firstName,
      lastName,
      email,
      username,
      temporaryPassword,
      phoneNumber,
      address,
      occupation,
      studentId
    } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !username || !temporaryPassword || !studentId) {
      return res.status(400).json({
        status: "error",
        message: "Missing required fields"
      });
    }

    // Check if username exists
    const existingUser = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUser) {
      return res.status(400).json({
        status: "error",
        message: "Username already exists"
      });
    }

    // Verify student exists and belongs to this school
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        user: { schoolId }
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found in your school"
      });
    }

    // Hash password
    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    // Create parent user and link to student
    const result = await prisma.$transaction(async (tx) => {
      // Create parent user
      const user = await tx.user.create({
        data: {
          firstName,
          lastName,
          email: email || null,
          username,
          password: hashedPassword,
          role: "PARENT",
          schoolId,
          phoneNumber: phoneNumber || null
        }
      });

      // Link parent to student
      const parentStudentLink = await tx.parentStudent.create({
        data: {
          parentUserId: user.id,
          studentId: student.id
        }
      });

      return { user, parentStudentLink };
    });

    return res.status(201).json({
      status: "success",
      message: "Parent account created and linked to student successfully",
      data: {
        credentials: {
          username,
          password: temporaryPassword
        },
        parent: {
          id: result.user.id,
          name: `${firstName} ${lastName}`,
          phoneNumber
        },
        linkedStudent: {
          name: `${student.user.firstName} ${student.user.lastName}`,
          rollNumber: student.rollNumber
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/students/:studentId/fees
 * Get detailed fee information for a student
 */
router.get("/students/:studentId/fees", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentId } = req.params;

    // Verify student belongs to this school
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        user: { schoolId }
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        },
        fees: {
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found"
      });
    }

    return res.json({
      status: "success",
      data: {
        student: {
          id: student.id,
          name: `${student.user.firstName} ${student.user.lastName}`,
          email: student.user.email,
          rollNumber: student.rollNumber,
          admissionNumber: student.admissionNumber,
          grade: student.grade,
          section: student.section
        },
        fees: student.fees.map(fee => ({
          id: fee.id,
          feeType: fee.feeType,
          amount: Number(fee.amount),
          dueDate: fee.dueDate,
          status: fee.status,
          paymentDate: fee.paymentDate,
          paymentMethod: fee.paymentMethod,
          transactionId: fee.transactionId,
          remarks: fee.remarks,
          createdAt: fee.createdAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accountant/students/:studentId/fees
 * Add a fee entry for a student
 */
router.post("/students/:studentId/fees", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentId } = req.params;
    const { feeType, amount, dueDate, remarks, term, academicYear } = req.body;

    // Validate required fields
    if (!feeType || !amount || !dueDate) {
      return res.status(400).json({
        status: "error",
        message: "Fee type, amount, and due date are required"
      });
    }

    // Verify student belongs to this school
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        user: { schoolId }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found"
      });
    }

    // Get current date for defaults
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1; // 1-12
    
    // Determine academic year (Apr-Mar cycle)
    let defaultAcademicYear;
    if (currentMonth >= 4) {
      defaultAcademicYear = `${currentYear}-${(currentYear + 1) % 100}`;
    } else {
      defaultAcademicYear = `${currentYear - 1}-${currentYear % 100}`;
    }
    
    // Determine term based on month
    let defaultTerm;
    if (currentMonth >= 4 && currentMonth <= 7) {
      defaultTerm = "Term I";
    } else if (currentMonth >= 8 && currentMonth <= 12) {
      defaultTerm = "Term II";
    } else {
      defaultTerm = "Term III";
    }

    // Create fee payment entry with defaults
    const fee = await prisma.feePayment.create({
      data: {
        studentId,
        feeType,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate),
        term: term || defaultTerm,
        academicYear: academicYear || defaultAcademicYear,
        status: "PENDING",
        remarks: remarks || null
      }
    });

    return res.status(201).json({
      status: "success",
      message: "Fee added successfully",
      data: {
        id: fee.id,
        feeType: fee.feeType,
        amount: Number(fee.amount),
        dueDate: fee.dueDate,
        status: fee.status
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/accountant/fees/:feeId
 * Update fee status (mark as paid)
 */
router.patch("/fees/:feeId", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { feeId } = req.params;
    const { status, paymentDate, paymentMethod, transactionId, remarks } = req.body;

    // Verify fee belongs to a student in this school
    const fee = await prisma.feePayment.findFirst({
      where: {
        id: feeId,
        student: {
          user: { schoolId }
        }
      }
    });

    if (!fee) {
      return res.status(404).json({
        status: "error",
        message: "Fee record not found"
      });
    }

    // Update fee
    const updatedFee = await prisma.feePayment.update({
      where: { id: feeId },
      data: {
        status: status || fee.status,
        paymentDate: paymentDate ? new Date(paymentDate) : fee.paymentDate,
        paymentMethod: paymentMethod || fee.paymentMethod,
        transactionId: transactionId || fee.transactionId,
        remarks: remarks !== undefined ? remarks : fee.remarks
      }
    });

    return res.json({
      status: "success",
      message: "Fee updated successfully",
      data: {
        id: updatedFee.id,
        status: updatedFee.status,
        paymentDate: updatedFee.paymentDate,
        paymentMethod: updatedFee.paymentMethod,
        transactionId: updatedFee.transactionId
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/fees/:feeId/invoice
 * Get invoice data for a paid fee
 */
router.get("/fees/:feeId/invoice", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { feeId } = req.params;

    // Get fee with student and school details
    const fee = await prisma.feePayment.findFirst({
      where: {
        id: feeId,
        student: {
          user: { schoolId }
        }
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                school: {
                  select: {
                    name: true,
                    code: true,
                    address: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!fee) {
      return res.status(404).json({
        status: "error",
        message: "Fee record not found"
      });
    }

    return res.json({
      status: "success",
      data: {
        invoice: {
          invoiceNumber: `INV-${fee.id.slice(0, 8).toUpperCase()}`,
          invoiceDate: fee.paymentDate || fee.createdAt,
          dueDate: fee.dueDate,
          status: fee.status
        },
        school: {
          name: fee.student.user.school.name,
          code: fee.student.user.school.code,
          address: fee.student.user.school.address
        },
        student: {
          name: `${fee.student.user.firstName} ${fee.student.user.lastName}`,
          rollNumber: fee.student.rollNumber,
          admissionNumber: fee.student.admissionNumber,
          grade: fee.student.grade,
          section: fee.student.section,
          email: fee.student.user.email
        },
        payment: {
          feeType: fee.feeType,
          amount: Number(fee.amount),
          paymentDate: fee.paymentDate,
          paymentMethod: fee.paymentMethod,
          transactionId: fee.transactionId,
          remarks: fee.remarks
        }
      }
    });
  } catch (error) {
    next(error);
  }
});


/**
 * GET /api/accountant/employees
 * Get all employees (teachers and staff) with salary information
 */
router.get("/employees", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    // Get all teachers
    const teachers = await prisma.teacher.findMany({
      where: {
        user: { schoolId }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            createdAt: true
          }
        }
      }
    });

    // Get all staff (users with STAFF role or other staff roles)
    const staff = await prisma.user.findMany({
      where: {
        schoolId,
        role: { in: ["DRIVER", "ACCOUNTANT", "MANAGEMENT"] }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    // Combine and format employee data
    const employees = [
      ...teachers.map(teacher => ({
        id: teacher.user.id,
        name: `${teacher.user.firstName} ${teacher.user.lastName}`,
        email: teacher.user.email,
        role: "TEACHER",
        employeeType: "Teaching Staff",
        employeeId: teacher.employeeId,
        department: teacher.department || "Academic",
        designation: teacher.designation || "Teacher",
        joiningDate: teacher.createdAt,
        status: "ACTIVE"
      })),
      ...staff.map(user => ({
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role,
        employeeType: user.role === "DRIVER" ? "Support Staff" : 
                     user.role === "ACCOUNTANT" ? "Administrative" :
                     user.role === "MANAGEMENT" ? "Management" : "Staff",
        employeeId: null,
        department: user.role === "DRIVER" ? "Transport" :
                   user.role === "ACCOUNTANT" ? "Accounts" :
                   user.role === "MANAGEMENT" ? "Administration" : "General",
        designation: user.role,
        joiningDate: user.createdAt,
        status: "ACTIVE"
      }))
    ];

    return res.json({
      status: "success",
      data: employees.sort((a, b) => a.name.localeCompare(b.name))
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/salary-records
 * Get salary payment records (invoices)
 */
router.get("/salary-records", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    // Get salary payment invoices
    const salaryPayments = await prisma.invoice.findMany({
      where: {
        schoolId,
        type: "SALARY_PAYMENT"
      },
      include: {
        items: true,
        relatedEmployee: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: {
        paidDate: "desc"
      },
      take: 100
    });

    const records = salaryPayments.map(payment => {
      // Extract month/year from description (format: "Salary payment for MM/YYYY")
      const match = payment.description?.match(/(\d+)\/(\d+)/);
      const month = match ? match[1] : null;
      const year = match ? match[2] : null;

      return {
        id: payment.id,
        paymentId: payment.invoiceNumber,
        employeeName: payment.clientName,
        employeeId: payment.relatedEmployeeId,
        month: month || new Date(payment.paidDate).getMonth() + 1,
        year: year || new Date(payment.paidDate).getFullYear(),
        grossSalary: Number(payment.subtotal),
        deductions: Number(payment.discountAmount),
        bonus: payment.items.find(i => i.description?.includes("Bonus"))?.amount || 0,
        netPay: Number(payment.totalAmount),
        paymentDate: payment.paidDate,
        paymentMethod: payment.paymentMethod,
        status: payment.status
      };
    });

    return res.json({
      status: "success",
      data: records
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/accountant/salary/pay
 * Record a salary payment for an employee
 */
router.post("/salary/pay", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const {
      employeeId,
      month,
      year,
      grossSalary,
      deductions,
      bonus,
      netPay,
      paymentMethod,
      paymentDate,
      remarks
    } = req.body;

    // Validate required fields
    if (!employeeId || !month || !year || grossSalary === undefined || !paymentMethod || !paymentDate) {
      return res.status(400).json({
        status: "error",
        message: "Missing required fields: employeeId, month, year, grossSalary, paymentMethod, paymentDate"
      });
    }

    // Verify employee belongs to this school
    const employee = await prisma.user.findFirst({
      where: {
        id: employeeId,
        schoolId
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true
      }
    });

    if (!employee) {
      return res.status(404).json({
        status: "error",
        message: "Employee not found in your school"
      });
    }

    // Check if salary already paid for this month/year
    const existingPayment = await prisma.invoice.findFirst({
      where: {
        schoolId,
        type: "SALARY_PAYMENT",
        relatedEmployeeId: employeeId,
        invoiceDate: {
          gte: new Date(year, month - 1, 1),
          lt: new Date(year, month, 1)
        }
      }
    });

    if (existingPayment) {
      return res.status(400).json({
        status: "error",
        message: `Salary already paid for ${month}/${year}. Invoice: ${existingPayment.invoiceNumber}`
      });
    }

    const finalGrossSalary = parseFloat(grossSalary);
    const finalDeductions = parseFloat(deductions || 0);
    const finalBonus = parseFloat(bonus || 0);
    const finalNetPay = netPay !== undefined ? parseFloat(netPay) : (finalGrossSalary - finalDeductions + finalBonus);

    // Generate invoice number
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
    
    const todayStart = new Date(today.setHours(0, 0, 0, 0));
    const todayEnd = new Date(today.setHours(23, 59, 59, 999));
    
    const todayCount = await prisma.invoice.count({
      where: {
        schoolId,
        createdAt: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    });

    const sequence = String(todayCount + 1).padStart(4, '0');
    const invoiceNumber = `SAL-${dateStr}-${sequence}`;

    // Create salary payment invoice
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        type: "SALARY_PAYMENT",
        status: "PAID",
        schoolId,
        clientName: `${employee.firstName} ${employee.lastName}`,
        description: `Salary payment for ${month}/${year}`,
        notes: remarks || null,
        subtotal: finalGrossSalary,
        taxAmount: 0,
        discountAmount: finalDeductions,
        totalAmount: finalNetPay,
        invoiceDate: new Date(paymentDate),
        dueDate: new Date(paymentDate),
        paidDate: new Date(paymentDate),
        paymentMethod,
        relatedEmployeeId: employeeId,
        createdBy: userId,
        issuedBy: userId,
        items: {
          create: [
            {
              description: `Gross Salary - ${month}/${year}`,
              quantity: 1,
              unitPrice: finalGrossSalary,
              amount: finalGrossSalary
            },
            ...(finalBonus > 0 ? [{
              description: "Bonus",
              quantity: 1,
              unitPrice: finalBonus,
              amount: finalBonus
            }] : []),
            ...(finalDeductions > 0 ? [{
              description: "Deductions",
              quantity: 1,
              unitPrice: -finalDeductions,
              amount: -finalDeductions
            }] : [])
          ]
        }
      },
      include: {
        items: true
      }
    });

    return res.status(201).json({
      status: "success",
      message: "Salary payment recorded successfully",
      data: {
        invoiceNumber: invoice.invoiceNumber,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        month,
        year,
        grossSalary: finalGrossSalary,
        deductions: finalDeductions,
        bonus: finalBonus,
        netPay: finalNetPay,
        paymentDate: invoice.paidDate
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/salary/:invoiceId/payslip
 * Get payslip data for a salary payment
 */
router.get("/salary/:invoiceId/payslip", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { invoiceId } = req.params;

    const invoice = await prisma.invoice.findFirst({
      where: {
        id: invoiceId,
        schoolId,
        type: "SALARY_PAYMENT"
      },
      include: {
        items: true,
        relatedEmployee: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      }
    });

    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Salary record not found"
      });
    }

    // Get school details
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: {
        name: true,
        code: true,
        address: true
      }
    });

    return res.json({
      status: "success",
      data: {
        payslip: {
          payslipNumber: invoice.invoiceNumber,
          month: invoice.description,
          paymentDate: invoice.paidDate
        },
        school,
        employee: {
          name: invoice.clientName,
          email: invoice.relatedEmployee?.email,
          role: invoice.relatedEmployee?.role,
          designation: invoice.relatedEmployee?.role
        },
        salary: {
          grossSalary: Number(invoice.subtotal),
          deductions: Number(invoice.discountAmount),
          bonus: invoice.items.find(i => i.description.includes("Bonus"))?.amount || 0,
          netPay: Number(invoice.totalAmount)
        },
        payment: {
          method: invoice.paymentMethod,
          date: invoice.paidDate
        },
        breakdown: invoice.items.map(item => ({
          description: item.description,
          amount: Number(item.amount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/students/:id
 * Get single student details with full profile
 */
router.get("/students/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const student = await prisma.student.findFirst({
      where: {
        id,
        user: { schoolId }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            username: true,
            createdAt: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found"
      });
    }

    return res.json({
      status: "success",
      ...student
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/accountant/students/:id
 * Update student profile (not credentials)
 */
router.patch("/students/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      address,
      bloodGroup,
      parentName,
      parentEmail,
      parentPhone
    } = req.body;

    // Verify student belongs to this school
    const student = await prisma.student.findFirst({
      where: {
        id,
        user: { schoolId }
      },
      include: {
        user: true
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found"
      });
    }

    // Update in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update user info
      if (firstName || lastName || email) {
        await tx.user.update({
          where: { id: student.userId },
          data: {
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(email && { email })
          }
        });
      }

      // Update student info
      const updatedStudent = await tx.student.update({
        where: { id },
        data: {
          ...(phoneNumber !== undefined && { phoneNumber }),
          ...(address !== undefined && { address }),
          ...(bloodGroup !== undefined && { bloodGroup }),
          ...(parentName !== undefined && { parentName }),
          ...(parentEmail !== undefined && { parentEmail }),
          ...(parentPhone !== undefined && { parentPhone })
        }
      });

      return updatedStudent;
    });

    return res.json({
      status: "success",
      message: "Student profile updated successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/parents
 * Get all parents with their children
 */
router.get("/parents", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    // Get all users with PARENT role
    const parentUsers = await prisma.user.findMany({
      where: {
        schoolId,
        role: "PARENT"
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        username: true,
        phoneNumber: true,
        createdAt: true
      }
    });

    // Get parent-student links
    const parentLinks = await prisma.parentStudent.findMany({
      where: {
        parentUserId: { in: parentUsers.map(p => p.id) }
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    // Map parents to their children
    const formattedParents = parentUsers.map(parent => {
      const links = parentLinks.filter(link => link.parentUserId === parent.id);
      return {
        id: parent.id,
        name: `${parent.firstName} ${parent.lastName}`,
        email: parent.email,
        phoneNumber: parent.phoneNumber,
        children: links.map(link => ({
          firstName: link.student.user.firstName,
          lastName: link.student.user.lastName,
          grade: link.student.grade,
          section: link.student.section,
          rollNumber: link.student.rollNumber,
          admissionNumber: link.student.admissionNumber
        }))
      };
    });

    return res.json({
      status: "success",
      data: formattedParents
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/parents/:id
 * Get single parent details with children
 */
router.get("/parents/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    // Get parent user
    const parent = await prisma.user.findFirst({
      where: {
        id,
        schoolId,
        role: "PARENT"
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        username: true,
        phoneNumber: true,
        createdAt: true
      }
    });

    if (!parent) {
      return res.status(404).json({
        status: "error",
        message: "Parent not found"
      });
    }

    // Get parent-student links
    const parentLinks = await prisma.parentStudent.findMany({
      where: {
        parentUserId: id
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    const formattedParent = {
      id: parent.id,
      user: parent,
      phoneNumber: parent.phoneNumber,
      children: parentLinks.map(link => ({
        firstName: link.student.user.firstName,
        lastName: link.student.user.lastName,
        grade: link.student.grade,
        section: link.student.section,
        rollNumber: link.student.rollNumber,
        admissionNumber: link.student.admissionNumber
      }))
    };

    return res.json({
      status: "success",
      ...formattedParent
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/accountant/parents/:id
 * Update parent profile (not credentials)
 */
router.patch("/parents/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const {
      firstName,
      lastName,
      email,
      phoneNumber
    } = req.body;

    // Verify parent belongs to this school
    const parent = await prisma.user.findFirst({
      where: {
        id,
        schoolId,
        role: "PARENT"
      }
    });

    if (!parent) {
      return res.status(404).json({
        status: "error",
        message: "Parent not found"
      });
    }

    // Update user info
    const updatedParent = await prisma.user.update({
      where: { id },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(email && { email }),
        ...(phoneNumber !== undefined && { phoneNumber })
      }
    });

    return res.json({
      status: "success",
      message: "Parent profile updated successfully",
      data: updatedParent
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/accountant/staff/:id
 * Get single staff member details
 */
router.get("/staff/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    // Try to find as teacher first
    let staffMember = await prisma.teacher.findFirst({
      where: {
        userId: id,
        user: { schoolId }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            username: true,
            role: true,
            createdAt: true
          }
        }
      }
    });

    if (staffMember) {
      return res.json({
        status: "success",
        id: staffMember.user.id,
        user: staffMember.user,
        role: "TEACHER",
        employeeId: staffMember.employeeId,
        department: staffMember.department,
        designation: staffMember.designation,
        phoneNumber: staffMember.phoneNumber,
        address: staffMember.address,
        joiningDate: staffMember.createdAt,
        status: "ACTIVE"
      });
    }

    // Otherwise find as general user (driver, accountant, management)
    const user = await prisma.user.findFirst({
      where: {
        id,
        schoolId,
        role: { in: ["DRIVER", "ACCOUNTANT", "MANAGEMENT"] }
      }
    });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "Staff member not found"
      });
    }

    // Check if driver and get additional details
    let driverDetails = null;
    if (user.role === "DRIVER") {
      driverDetails = await prisma.driver.findUnique({
        where: { userId: user.id }
      });
    }

    return res.json({
      status: "success",
      id: user.id,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        role: user.role,
        createdAt: user.createdAt
      },
      role: user.role,
      employeeId: driverDetails?.employeeId || null,
      department: user.role === "DRIVER" ? "Transport" :
                 user.role === "ACCOUNTANT" ? "Accounts" :
                 user.role === "MANAGEMENT" ? "Administration" : "General",
      designation: user.role,
      phoneNumber: driverDetails?.phoneNumber || null,
      address: driverDetails?.address || null,
      joiningDate: user.createdAt,
      status: "ACTIVE"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/accountant/staff/:id
 * Update staff profile (not credentials)
 */
router.patch("/staff/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      department,
      address
    } = req.body;

    // Check if teacher
    const teacher = await prisma.teacher.findFirst({
      where: {
        userId: id,
        user: { schoolId }
      }
    });

    if (teacher) {
      // Update teacher
      const result = await prisma.$transaction(async (tx) => {
        // Update user
        if (firstName || lastName || email) {
          await tx.user.update({
            where: { id },
            data: {
              ...(firstName && { firstName }),
              ...(lastName && { lastName }),
              ...(email && { email })
            }
          });
        }

        // Update teacher
        const updatedTeacher = await tx.teacher.update({
          where: { id: teacher.id },
          data: {
            ...(department !== undefined && { department }),
            ...(phoneNumber !== undefined && { phoneNumber }),
            ...(address !== undefined && { address })
          }
        });

        return updatedTeacher;
      });

      return res.json({
        status: "success",
        message: "Staff profile updated successfully",
        data: result
      });
    }

    // Check if driver
    const driver = await prisma.driver.findFirst({
      where: {
        userId: id,
        user: { schoolId }
      }
    });

    if (driver) {
      // Update driver
      const result = await prisma.$transaction(async (tx) => {
        // Update user
        if (firstName || lastName || email) {
          await tx.user.update({
            where: { id },
            data: {
              ...(firstName && { firstName }),
              ...(lastName && { lastName }),
              ...(email && { email })
            }
          });
        }

        // Update driver
        const updatedDriver = await tx.driver.update({
          where: { id: driver.id },
          data: {
            ...(phoneNumber !== undefined && { phoneNumber }),
            ...(address !== undefined && { address })
          }
        });

        return updatedDriver;
      });

      return res.json({
        status: "success",
        message: "Staff profile updated successfully",
        data: result
      });
    }

    // Otherwise update as regular user
    const user = await prisma.user.findFirst({
      where: {
        id,
        schoolId,
        role: { in: ["ACCOUNTANT", "MANAGEMENT"] }
      }
    });

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "Staff member not found"
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(email && { email })
      }
    });

    return res.json({
      status: "success",
      message: "Staff profile updated successfully",
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
});

export default router;
