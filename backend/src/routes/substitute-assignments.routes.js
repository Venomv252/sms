import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";

const router = Router();

// All routes require authentication
router.use(auth);

// ============================================================
// GET ALL SUBSTITUTE ASSIGNMENTS (with filtering)
// ============================================================
router.get(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER"),
  async (req, res, next) => {
    try {
      const { role, schoolId, id } = req.user;
      const { date, classId, substituteTeacherId, page = 1, limit = 100 } = req.query;

      // Build where clause
      let where = {};

      if (role === "SUPER_ADMIN") {
        // Super admin sees all assignments
        where = {};
      } else if (schoolId) {
        // School-scoped users see only their school's assignments
        where.class = { teacher: { user: { schoolId } } };
      } else {
        return res.status(403).json({
          status: "error",
          message: "Your account is not assigned to a school"
        });
      }

      // Apply filters
      if (date) {
        const filterDate = new Date(date);
        where.date = {
          gte: new Date(filterDate.setHours(0, 0, 0, 0)),
          lte: new Date(filterDate.setHours(23, 59, 59, 999))
        };
      }
      if (classId) where.classId = classId;
      if (substituteTeacherId) where.substituteTeacherId = substituteTeacherId;

      // If teacher role, show assignments where they are the substitute
      if (role === "TEACHER") {
        const teacher = await prisma.teacher.findUnique({
          where: { userId: id },
          select: { id: true }
        });
        if (teacher) {
          where.substituteTeacherId = teacher.id;
        }
      }

      const [assignments, total] = await Promise.all([
        prisma.substituteAssignment.findMany({
          where,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          include: {
            class: {
              select: {
                id: true,
                name: true,
                grade: true,
                section: true,
                academicYear: true,
                subject: {
                  select: {
                    id: true,
                    name: true,
                    code: true
                  }
                },
                teacher: {
                  select: {
                    id: true,
                    employeeId: true,
                    user: {
                      select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true
                      }
                    }
                  }
                }
              }
            },
            substituteTeacher: {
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
            }
          },
          orderBy: [
            { date: "desc" },
            { createdAt: "desc" }
          ]
        }),
        prisma.substituteAssignment.count({ where })
      ]);

      return res.json({
        status: "success",
        data: {
          assignments: assignments.map(assignment => ({
            id: assignment.id,
            date: assignment.date,
            reason: assignment.reason,
            notes: assignment.notes,
            class: {
              id: assignment.class.id,
              name: assignment.class.name,
              grade: assignment.class.grade,
              section: assignment.class.section,
              academicYear: assignment.class.academicYear,
              subject: assignment.class.subject,
              originalTeacher: {
                id: assignment.class.teacher.id,
                employeeId: assignment.class.teacher.employeeId,
                name: `${assignment.class.teacher.user.firstName} ${assignment.class.teacher.user.lastName}`,
                email: assignment.class.teacher.user.email
              }
            },
            substituteTeacher: {
              id: assignment.substituteTeacher.id,
              employeeId: assignment.substituteTeacher.employeeId,
              name: `${assignment.substituteTeacher.user.firstName} ${assignment.substituteTeacher.user.lastName}`,
              email: assignment.substituteTeacher.user.email,
              department: assignment.substituteTeacher.department,
              designation: assignment.substituteTeacher.designation
            },
            createdAt: assignment.createdAt,
            updatedAt: assignment.updatedAt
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
// GET SINGLE SUBSTITUTE ASSIGNMENT BY ID
// ============================================================
router.get(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;

      const where = { id };
      
      if (role !== "SUPER_ADMIN" && schoolId) {
        where.class = { teacher: { user: { schoolId } } };
      }

      const assignment = await prisma.substituteAssignment.findFirst({
        where,
        include: {
          class: {
            select: {
              id: true,
              name: true,
              grade: true,
              section: true,
              academicYear: true,
              subject: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                  description: true
                }
              },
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
                      email: true,
                      phoneNumber: true
                    }
                  }
                }
              }
            }
          },
          substituteTeacher: {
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
                  email: true,
                  phoneNumber: true
                }
              }
            }
          }
        }
      });

      if (!assignment) {
        return res.status(404).json({
          status: "error",
          message: "Substitute assignment not found"
        });
      }

      return res.json({
        status: "success",
        data: {
          id: assignment.id,
          date: assignment.date,
          reason: assignment.reason,
          notes: assignment.notes,
          class: {
            id: assignment.class.id,
            name: assignment.class.name,
            grade: assignment.class.grade,
            section: assignment.class.section,
            academicYear: assignment.class.academicYear,
            subject: assignment.class.subject,
            originalTeacher: {
              id: assignment.class.teacher.id,
              employeeId: assignment.class.teacher.employeeId,
              name: `${assignment.class.teacher.user.firstName} ${assignment.class.teacher.user.lastName}`,
              email: assignment.class.teacher.user.email,
              phoneNumber: assignment.class.teacher.phoneNumber,
              department: assignment.class.teacher.department,
              designation: assignment.class.teacher.designation
            }
          },
          substituteTeacher: {
            id: assignment.substituteTeacher.id,
            employeeId: assignment.substituteTeacher.employeeId,
            name: `${assignment.substituteTeacher.user.firstName} ${assignment.substituteTeacher.user.lastName}`,
            email: assignment.substituteTeacher.user.email,
            phoneNumber: assignment.substituteTeacher.phoneNumber,
            department: assignment.substituteTeacher.department,
            designation: assignment.substituteTeacher.designation
          },
          createdAt: assignment.createdAt,
          updatedAt: assignment.updatedAt
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// CREATE NEW SUBSTITUTE ASSIGNMENT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { date, classId, substituteTeacherId, reason, notes } = req.body;

      // Validation
      if (!date || !classId || !substituteTeacherId || !reason?.trim()) {
        return res.status(400).json({
          status: "error",
          message: "Date, class, substitute teacher, and reason are required"
        });
      }

      if (role !== "SUPER_ADMIN" && !schoolId) {
        return res.status(403).json({
          status: "error",
          message: "Your account is not assigned to a school"
        });
      }

      // Parse and validate date
      const assignmentDate = new Date(date);
      if (isNaN(assignmentDate.getTime())) {
        return res.status(400).json({
          status: "error",
          message: "Invalid date format"
        });
      }

      // Normalize date to start of day
      assignmentDate.setHours(0, 0, 0, 0);

      // Verify class exists and belongs to the school
      const classData = await prisma.class.findFirst({
        where: {
          id: classId,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        },
        include: {
          teacher: {
            select: {
              id: true,
              user: {
                select: {
                  schoolId: true,
                  firstName: true,
                  lastName: true
                }
              }
            }
          }
        }
      });

      if (!classData) {
        return res.status(404).json({
          status: "error",
          message: "Class not found in your school"
        });
      }

      // Verify substitute teacher exists and belongs to the school
      const substituteTeacher = await prisma.teacher.findFirst({
        where: {
          id: substituteTeacherId,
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

      if (!substituteTeacher) {
        return res.status(404).json({
          status: "error",
          message: "Substitute teacher not found in your school"
        });
      }

      // Check if substitute teacher is the same as original teacher
      if (substituteTeacher.id === classData.teacher.id) {
        return res.status(400).json({
          status: "error",
          message: "Substitute teacher cannot be the same as the original teacher"
        });
      }

      // Check for duplicate assignment (same class and date)
      const existingAssignment = await prisma.substituteAssignment.findFirst({
        where: {
          classId,
          date: {
            gte: new Date(assignmentDate.setHours(0, 0, 0, 0)),
            lte: new Date(assignmentDate.setHours(23, 59, 59, 999))
          }
        }
      });

      if (existingAssignment) {
        return res.status(409).json({
          status: "error",
          message: "A substitute assignment already exists for this class on this date"
        });
      }

      // Create the substitute assignment
      const newAssignment = await prisma.substituteAssignment.create({
        data: {
          date: assignmentDate,
          classId,
          substituteTeacherId,
          reason: reason.trim(),
          notes: notes?.trim() || null
        },
        include: {
          class: {
            select: {
              id: true,
              name: true,
              grade: true,
              section: true,
              subject: {
                select: {
                  name: true,
                  code: true
                }
              },
              teacher: {
                select: {
                  id: true,
                  user: {
                    select: {
                      firstName: true,
                      lastName: true
                    }
                  }
                }
              }
            }
          },
          substituteTeacher: {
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
        message: "Substitute assignment created successfully",
        data: {
          id: newAssignment.id,
          date: newAssignment.date,
          reason: newAssignment.reason,
          notes: newAssignment.notes,
          class: {
            id: newAssignment.class.id,
            name: newAssignment.class.name,
            grade: newAssignment.class.grade,
            section: newAssignment.class.section,
            subject: newAssignment.class.subject,
            originalTeacher: {
              id: newAssignment.class.teacher.id,
              name: `${newAssignment.class.teacher.user.firstName} ${newAssignment.class.teacher.user.lastName}`
            }
          },
          substituteTeacher: {
            id: newAssignment.substituteTeacher.id,
            employeeId: newAssignment.substituteTeacher.employeeId,
            name: `${newAssignment.substituteTeacher.user.firstName} ${newAssignment.substituteTeacher.user.lastName}`,
            email: newAssignment.substituteTeacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// UPDATE SUBSTITUTE ASSIGNMENT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.patch(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;
      const { date, substituteTeacherId, reason, notes } = req.body;

      // Verify assignment exists and belongs to school
      const existingAssignment = await prisma.substituteAssignment.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { class: { teacher: { user: { schoolId } } } })
        },
        include: {
          class: {
            select: {
              teacher: {
                select: {
                  id: true
                }
              }
            }
          }
        }
      });

      if (!existingAssignment) {
        return res.status(404).json({
          status: "error",
          message: "Substitute assignment not found"
        });
      }

      // Build update data
      const updateData = {};

      if (date !== undefined) {
        const assignmentDate = new Date(date);
        if (isNaN(assignmentDate.getTime())) {
          return res.status(400).json({
            status: "error",
            message: "Invalid date format"
          });
        }
        assignmentDate.setHours(0, 0, 0, 0);
        updateData.date = assignmentDate;
      }

      if (reason !== undefined) {
        if (!reason.trim()) {
          return res.status(400).json({
            status: "error",
            message: "Reason cannot be empty"
          });
        }
        updateData.reason = reason.trim();
      }

      if (notes !== undefined) {
        updateData.notes = notes?.trim() || null;
      }

      // Verify substitute teacher if being updated
      if (substituteTeacherId) {
        const substituteTeacher = await prisma.teacher.findFirst({
          where: {
            id: substituteTeacherId,
            ...(role !== "SUPER_ADMIN" && { user: { schoolId } })
          }
        });

        if (!substituteTeacher) {
          return res.status(404).json({
            status: "error",
            message: "Substitute teacher not found in your school"
          });
        }

        // Check if substitute teacher is the same as original teacher
        if (substituteTeacher.id === existingAssignment.class.teacher.id) {
          return res.status(400).json({
            status: "error",
            message: "Substitute teacher cannot be the same as the original teacher"
          });
        }

        updateData.substituteTeacherId = substituteTeacherId;
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No valid fields to update"
        });
      }

      // Update the assignment
      const updatedAssignment = await prisma.substituteAssignment.update({
        where: { id },
        data: updateData,
        include: {
          class: {
            select: {
              id: true,
              name: true,
              grade: true,
              section: true,
              subject: {
                select: {
                  name: true,
                  code: true
                }
              },
              teacher: {
                select: {
                  id: true,
                  user: {
                    select: {
                      firstName: true,
                      lastName: true
                    }
                  }
                }
              }
            }
          },
          substituteTeacher: {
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
        message: "Substitute assignment updated successfully",
        data: {
          id: updatedAssignment.id,
          date: updatedAssignment.date,
          reason: updatedAssignment.reason,
          notes: updatedAssignment.notes,
          class: {
            id: updatedAssignment.class.id,
            name: updatedAssignment.class.name,
            grade: updatedAssignment.class.grade,
            section: updatedAssignment.class.section,
            subject: updatedAssignment.class.subject,
            originalTeacher: {
              id: updatedAssignment.class.teacher.id,
              name: `${updatedAssignment.class.teacher.user.firstName} ${updatedAssignment.class.teacher.user.lastName}`
            }
          },
          substituteTeacher: {
            id: updatedAssignment.substituteTeacher.id,
            employeeId: updatedAssignment.substituteTeacher.employeeId,
            name: `${updatedAssignment.substituteTeacher.user.firstName} ${updatedAssignment.substituteTeacher.user.lastName}`,
            email: updatedAssignment.substituteTeacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DELETE SUBSTITUTE ASSIGNMENT (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.delete(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;

      // Verify assignment exists and belongs to school
      const existingAssignment = await prisma.substituteAssignment.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { class: { teacher: { user: { schoolId } } } })
        }
      });

      if (!existingAssignment) {
        return res.status(404).json({
          status: "error",
          message: "Substitute assignment not found"
        });
      }

      // Delete the assignment
      await prisma.substituteAssignment.delete({
        where: { id }
      });

      return res.json({
        status: "success",
        message: "Substitute assignment deleted successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
