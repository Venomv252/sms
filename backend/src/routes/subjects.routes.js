import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";

const router = Router();

// All routes require authentication
router.use(auth);

// ============================================================
// GET ALL SUBJECTS (with filtering and pagination)
// ============================================================
router.get(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER", "STUDENT"),
  async (req, res, next) => {
    try {
      const { role, schoolId, id } = req.user;
      const { teacherId, search, page = 1, limit = 100 } = req.query;

      // Build where clause
      let where = {};

      if (role === "SUPER_ADMIN") {
        // Super admin sees all subjects
        where = {};
      } else if (schoolId) {
        // School-scoped users see only their school's subjects
        where.teacher = { user: { schoolId } };
      } else {
        return res.status(403).json({
          status: "error",
          message: "Your account is not assigned to a school"
        });
      }

      // Apply filters
      if (teacherId) where.teacherId = teacherId;
      
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { code: { contains: search, mode: "insensitive" } }
        ];
      }

      // If teacher role, only show their subjects
      if (role === "TEACHER") {
        const teacher = await prisma.teacher.findUnique({
          where: { userId: id },
          select: { id: true }
        });
        if (teacher) {
          where.teacherId = teacher.id;
        }
      }

      const [subjects, total] = await Promise.all([
        prisma.subject.findMany({
          where,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          include: {
            teacher: {
              select: {
                id: true,
                employeeId: true,
                department: true,
                designation: true,
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true
                  }
                }
              }
            },
            _count: {
              select: {
                classes: true,
                homework: true,
                results: true,
                notes: true
              }
            }
          },
          orderBy: [
            { name: "asc" }
          ]
        }),
        prisma.subject.count({ where })
      ]);

      return res.json({
        status: "success",
        data: {
          subjects: subjects.map(subject => ({
            id: subject.id,
            name: subject.name,
            code: subject.code,
            description: subject.description,
            credits: subject.credits,
            teacher: {
              id: subject.teacher.id,
              employeeId: subject.teacher.employeeId,
              name: `${subject.teacher.user.firstName} ${subject.teacher.user.lastName}`,
              email: subject.teacher.user.email,
              department: subject.teacher.department,
              designation: subject.teacher.designation
            },
            stats: {
              classes: subject._count.classes,
              homework: subject._count.homework,
              results: subject._count.results,
              notes: subject._count.notes
            },
            createdAt: subject.createdAt
          })),
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / parseInt(limit))
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// GET SINGLE SUBJECT BY ID
// ============================================================
router.get(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER", "STUDENT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;

      const where = { id };
      
      if (role !== "SUPER_ADMIN" && schoolId) {
        where.teacher = { user: { schoolId } };
      }

      const subject = await prisma.subject.findFirst({
        where,
        include: {
          teacher: {
            select: {
              id: true,
              employeeId: true,
              department: true,
              designation: true,
              phoneNumber: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true
                }
              }
            }
          },
          classes: {
            select: {
              id: true,
              name: true,
              grade: true,
              section: true,
              academicYear: true
            }
          },
          _count: {
            select: {
              classes: true,
              homework: true,
              results: true,
              notes: true
            }
          }
        }
      });

      if (!subject) {
        return res.status(404).json({
          status: "error",
          message: "Subject not found"
        });
      }

      return res.json({
        status: "success",
        data: {
          id: subject.id,
          name: subject.name,
          code: subject.code,
          description: subject.description,
          credits: subject.credits,
          teacher: {
            id: subject.teacher.id,
            employeeId: subject.teacher.employeeId,
            name: `${subject.teacher.user.firstName} ${subject.teacher.user.lastName}`,
            email: subject.teacher.user.email,
            department: subject.teacher.department,
            designation: subject.teacher.designation,
            phoneNumber: subject.teacher.phoneNumber
          },
          classes: subject.classes,
          stats: {
            classes: subject._count.classes,
            homework: subject._count.homework,
            results: subject._count.results,
            notes: subject._count.notes
          },
          createdAt: subject.createdAt,
          updatedAt: subject.updatedAt
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// CREATE NEW SUBJECT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { name, code, description, teacherId, credits = 1 } = req.body;

      // Validation
      if (!name?.trim() || !code?.trim() || !teacherId) {
        return res.status(400).json({
          status: "error",
          message: "Name, code, and teacher are required"
        });
      }

      if (role !== "SUPER_ADMIN" && !schoolId) {
        return res.status(403).json({
          status: "error",
          message: "Your account is not assigned to a school"
        });
      }

      // Verify teacher exists and belongs to the school
      const teacher = await prisma.teacher.findFirst({
        where: {
          id: teacherId,
          ...(role !== "SUPER_ADMIN" && { user: { schoolId } })
        },
        include: {
          user: {
            select: { 
              schoolId: true,
              firstName: true,
              lastName: true
            }
          }
        }
      });

      if (!teacher) {
        return res.status(404).json({
          status: "error",
          message: "Teacher not found in your school"
        });
      }

      // Check for duplicate subject code
      const existingSubject = await prisma.subject.findUnique({
        where: { code: code.trim().toUpperCase() }
      });

      if (existingSubject) {
        return res.status(409).json({
          status: "error",
          message: "A subject with this code already exists"
        });
      }

      // Validate credits
      const creditsValue = parseInt(credits);
      if (isNaN(creditsValue) || creditsValue < 1 || creditsValue > 10) {
        return res.status(400).json({
          status: "error",
          message: "Credits must be a number between 1 and 10"
        });
      }

      // Create the subject
      const newSubject = await prisma.subject.create({
        data: {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description?.trim() || null,
          teacherId,
          credits: creditsValue
        },
        include: {
          teacher: {
            select: {
              id: true,
              employeeId: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true
                }
              }
            }
          }
        }
      });

      return res.status(201).json({
        status: "success",
        message: "Subject created successfully",
        data: {
          id: newSubject.id,
          name: newSubject.name,
          code: newSubject.code,
          description: newSubject.description,
          credits: newSubject.credits,
          teacher: {
            id: newSubject.teacher.id,
            employeeId: newSubject.teacher.employeeId,
            name: `${newSubject.teacher.user.firstName} ${newSubject.teacher.user.lastName}`,
            email: newSubject.teacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// UPDATE SUBJECT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.patch(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;
      const { name, code, description, teacherId, credits } = req.body;

      // Verify subject exists and belongs to school
      const existingSubject = await prisma.subject.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        }
      });

      if (!existingSubject) {
        return res.status(404).json({
          status: "error",
          message: "Subject not found"
        });
      }

      // Build update data
      const updateData = {};
      if (name !== undefined) updateData.name = name.trim();
      if (description !== undefined) updateData.description = description?.trim() || null;

      // Handle code update with uniqueness check
      if (code !== undefined) {
        const normalizedCode = code.trim().toUpperCase();
        if (normalizedCode !== existingSubject.code) {
          const codeExists = await prisma.subject.findUnique({
            where: { code: normalizedCode }
          });
          if (codeExists) {
            return res.status(409).json({
              status: "error",
              message: "A subject with this code already exists"
            });
          }
          updateData.code = normalizedCode;
        }
      }

      // Verify teacher if being updated
      if (teacherId) {
        const teacher = await prisma.teacher.findFirst({
          where: {
            id: teacherId,
            ...(role !== "SUPER_ADMIN" && { user: { schoolId } })
          }
        });

        if (!teacher) {
          return res.status(404).json({
            status: "error",
            message: "Teacher not found in your school"
          });
        }
        updateData.teacherId = teacherId;
      }

      // Validate credits if provided
      if (credits !== undefined) {
        const creditsValue = parseInt(credits);
        if (isNaN(creditsValue) || creditsValue < 1 || creditsValue > 10) {
          return res.status(400).json({
            status: "error",
            message: "Credits must be a number between 1 and 10"
          });
        }
        updateData.credits = creditsValue;
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No valid fields to update"
        });
      }

      // Update the subject
      const updatedSubject = await prisma.subject.update({
        where: { id },
        data: updateData,
        include: {
          teacher: {
            select: {
              id: true,
              employeeId: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true
                }
              }
            }
          }
        }
      });

      return res.json({
        status: "success",
        message: "Subject updated successfully",
        data: {
          id: updatedSubject.id,
          name: updatedSubject.name,
          code: updatedSubject.code,
          description: updatedSubject.description,
          credits: updatedSubject.credits,
          teacher: {
            id: updatedSubject.teacher.id,
            employeeId: updatedSubject.teacher.employeeId,
            name: `${updatedSubject.teacher.user.firstName} ${updatedSubject.teacher.user.lastName}`,
            email: updatedSubject.teacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DELETE SUBJECT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.delete(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;

      // Verify subject exists and belongs to school
      const existingSubject = await prisma.subject.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        },
        include: {
          _count: {
            select: {
              classes: true,
              homework: true,
              results: true,
              notes: true
            }
          }
        }
      });

      if (!existingSubject) {
        return res.status(404).json({
          status: "error",
          message: "Subject not found"
        });
      }

      // Check if subject has related records
      const totalRecords = existingSubject._count.classes + 
                          existingSubject._count.homework + 
                          existingSubject._count.results + 
                          existingSubject._count.notes;

      if (totalRecords > 0) {
        return res.status(409).json({
          status: "error",
          message: `Cannot delete subject with existing records (${existingSubject._count.classes} classes, ${existingSubject._count.homework} homework, ${existingSubject._count.results} results, ${existingSubject._count.notes} notes)`,
          details: {
            classes: existingSubject._count.classes,
            homework: existingSubject._count.homework,
            results: existingSubject._count.results,
            notes: existingSubject._count.notes
          }
        });
      }

      // Delete the subject
      await prisma.subject.delete({
        where: { id }
      });

      return res.json({
        status: "success",
        message: "Subject deleted successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
