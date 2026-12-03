import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";

const router = Router();

// All routes require authentication
router.use(auth);

// ============================================================
// GET ALL CLASSES (with filtering and pagination)
// ============================================================
router.get(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "TEACHER"),
  async (req, res, next) => {
    try {
      const { role, schoolId, id } = req.user;
      const { grade, section, teacherId, subjectId, page = 1, limit = 50 } = req.query;

      // Build where clause
      let where = {};

      if (role === "SUPER_ADMIN") {
        // Super admin sees all classes
        where = {};
      } else if (schoolId) {
        // School-scoped users see only their school's classes
        where.teacher = { user: { schoolId } };
      } else {
        return res.status(403).json({
          status: "error",
          message: "Your account is not assigned to a school"
        });
      }

      // Apply filters
      if (grade) where.grade = grade;
      if (section) where.section = section;
      if (teacherId) where.teacherId = teacherId;
      if (subjectId) where.subjectId = subjectId;

      // If teacher role, show their regular classes AND classes they're substituting for today
      if (role === "TEACHER") {
        const teacher = await prisma.teacher.findUnique({
          where: { userId: id },
          select: { id: true }
        });
        
        if (teacher) {
          // Get today's date range for substitute assignments
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);

          // Find classes where teacher is substitute for today
          const substituteAssignments = await prisma.substituteAssignment.findMany({
            where: {
              substituteTeacherId: teacher.id,
              date: {
                gte: today,
                lt: tomorrow
              }
            },
            select: {
              classId: true
            }
          });

          const substituteClassIds = substituteAssignments.map(a => a.classId);

          // Show regular classes OR classes they're substituting for
          if (substituteClassIds.length > 0) {
            where.OR = [
              { teacherId: teacher.id },
              { id: { in: substituteClassIds } }
            ];
            delete where.teacherId; // Remove the direct teacherId filter since we're using OR
          } else {
            where.teacherId = teacher.id;
          }
        }
      }

      const [classes, total] = await Promise.all([
        prisma.class.findMany({
          where,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          include: {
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
                    email: true
                  }
                }
              }
            },
            _count: {
              select: {
                attendance: true,
                homework: true
              }
            }
          },
          orderBy: [
            { grade: "asc" },
            { section: "asc" },
            { name: "asc" }
          ]
        }),
        prisma.class.count({ where })
      ]);

      // For teachers, check which classes they're substituting for today
      let substituteInfo = {};
      if (role === "TEACHER") {
        const teacher = await prisma.teacher.findUnique({
          where: { userId: id },
          select: { id: true }
        });
        
        if (teacher) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);

          const substituteAssignments = await prisma.substituteAssignment.findMany({
            where: {
              substituteTeacherId: teacher.id,
              date: {
                gte: today,
                lt: tomorrow
              }
            }
          });

          // Create a map of classId to assignment info
          substituteAssignments.forEach(assignment => {
            substituteInfo[assignment.classId] = {
              reason: assignment.reason,
              notes: assignment.notes
            };
          });
        }
      }

      return res.json({
        status: "success",
        data: {
          classes: classes.map(cls => ({
            id: cls.id,
            name: cls.name,
            grade: cls.grade,
            section: cls.section,
            academicYear: cls.academicYear,
            subject: cls.subject,
            teacher: {
              id: cls.teacher.id,
              employeeId: cls.teacher.employeeId,
              name: `${cls.teacher.user.firstName} ${cls.teacher.user.lastName}`,
              email: cls.teacher.user.email,
              department: cls.teacher.department,
              designation: cls.teacher.designation
            },
            isSubstitute: !!substituteInfo[cls.id],
            substituteInfo: substituteInfo[cls.id] || null,
            attendanceCount: cls._count.attendance,
            homeworkCount: cls._count.homework,
            createdAt: cls.createdAt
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
// GET SINGLE CLASS BY ID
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
        where.teacher = { user: { schoolId } };
      }

      const classData = await prisma.class.findFirst({
        where,
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              description: true,
              credits: true
            }
          },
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
          _count: {
            select: {
              attendance: true,
              homework: true,
              schedule: true
            }
          }
        }
      });

      if (!classData) {
        return res.status(404).json({
          status: "error",
          message: "Class not found"
        });
      }

      return res.json({
        status: "success",
        data: {
          id: classData.id,
          name: classData.name,
          grade: classData.grade,
          section: classData.section,
          academicYear: classData.academicYear,
          subject: classData.subject,
          teacher: {
            id: classData.teacher.id,
            employeeId: classData.teacher.employeeId,
            name: `${classData.teacher.user.firstName} ${classData.teacher.user.lastName}`,
            email: classData.teacher.user.email,
            department: classData.teacher.department,
            designation: classData.teacher.designation,
            phoneNumber: classData.teacher.phoneNumber
          },
          stats: {
            attendanceRecords: classData._count.attendance,
            homeworkAssignments: classData._count.homework,
            schedules: classData._count.schedule
          },
          createdAt: classData.createdAt,
          updatedAt: classData.updatedAt
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// CREATE NEW CLASS (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { name, grade, section, subjectId, teacherId, academicYear } = req.body;

      // Validation
      if (!name?.trim() || !grade?.trim() || !section?.trim() || !subjectId || !teacherId || !academicYear) {
        return res.status(400).json({
          status: "error",
          message: "Name, grade, section, subject, teacher, and academic year are required"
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
            select: { schoolId: true }
          }
        }
      });

      if (!teacher) {
        return res.status(404).json({
          status: "error",
          message: "Teacher not found in your school"
        });
      }

      // Verify subject exists and belongs to a teacher in the school
      const subject = await prisma.subject.findFirst({
        where: {
          id: subjectId,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        }
      });

      if (!subject) {
        return res.status(404).json({
          status: "error",
          message: "Subject not found in your school"
        });
      }

      // Check for duplicate class (same grade, section, subject, academic year)
      const existingClass = await prisma.class.findFirst({
        where: {
          grade: grade.trim(),
          section: section.trim(),
          subjectId,
          academicYear: academicYear.trim(),
          teacher: role !== "SUPER_ADMIN" ? { user: { schoolId } } : undefined
        }
      });

      if (existingClass) {
        return res.status(409).json({
          status: "error",
          message: "A class with this grade, section, subject, and academic year already exists"
        });
      }

      // Create the class
      const newClass = await prisma.class.create({
        data: {
          name: name.trim(),
          grade: grade.trim(),
          section: section.trim(),
          subjectId,
          teacherId,
          academicYear: academicYear.trim()
        },
        include: {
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
        message: "Class created successfully",
        data: {
          id: newClass.id,
          name: newClass.name,
          grade: newClass.grade,
          section: newClass.section,
          academicYear: newClass.academicYear,
          subject: newClass.subject,
          teacher: {
            id: newClass.teacher.id,
            employeeId: newClass.teacher.employeeId,
            name: `${newClass.teacher.user.firstName} ${newClass.teacher.user.lastName}`,
            email: newClass.teacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// UPDATE CLASS (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.patch(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;
      const { name, grade, section, subjectId, teacherId, academicYear } = req.body;

      // Verify class exists and belongs to school
      const existingClass = await prisma.class.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        }
      });

      if (!existingClass) {
        return res.status(404).json({
          status: "error",
          message: "Class not found"
        });
      }

      // Build update data
      const updateData = {};
      if (name !== undefined) updateData.name = name.trim();
      if (grade !== undefined) updateData.grade = grade.trim();
      if (section !== undefined) updateData.section = section.trim();
      if (academicYear !== undefined) updateData.academicYear = academicYear.trim();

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

      // Verify subject if being updated
      if (subjectId) {
        const subject = await prisma.subject.findFirst({
          where: {
            id: subjectId,
            ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
          }
        });

        if (!subject) {
          return res.status(404).json({
            status: "error",
            message: "Subject not found in your school"
          });
        }
        updateData.subjectId = subjectId;
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No valid fields to update"
        });
      }

      // Update the class
      const updatedClass = await prisma.class.update({
        where: { id },
        data: updateData,
        include: {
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
        message: "Class updated successfully",
        data: {
          id: updatedClass.id,
          name: updatedClass.name,
          grade: updatedClass.grade,
          section: updatedClass.section,
          academicYear: updatedClass.academicYear,
          subject: updatedClass.subject,
          teacher: {
            id: updatedClass.teacher.id,
            employeeId: updatedClass.teacher.employeeId,
            name: `${updatedClass.teacher.user.firstName} ${updatedClass.teacher.user.lastName}`,
            email: updatedClass.teacher.user.email
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DELETE CLASS (ACCOUNTANT, PRINCIPAL, MANAGEMENT)
// ============================================================
router.delete(
  "/:id",
  allowRoles("SUPER_ADMIN", "DIRECTOR", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT"),
  async (req, res, next) => {
    try {
      const { role, schoolId } = req.user;
      const { id } = req.params;

      // Verify class exists and belongs to school
      const existingClass = await prisma.class.findFirst({
        where: {
          id,
          ...(role !== "SUPER_ADMIN" && { teacher: { user: { schoolId } } })
        },
        include: {
          _count: {
            select: {
              attendance: true,
              homework: true
            }
          }
        }
      });

      if (!existingClass) {
        return res.status(404).json({
          status: "error",
          message: "Class not found"
        });
      }

      // Check if class has attendance or homework records
      if (existingClass._count.attendance > 0 || existingClass._count.homework > 0) {
        return res.status(409).json({
          status: "error",
          message: `Cannot delete class with existing records (${existingClass._count.attendance} attendance, ${existingClass._count.homework} homework). Please archive instead.`,
          details: {
            attendanceRecords: existingClass._count.attendance,
            homeworkRecords: existingClass._count.homework
          }
        });
      }

      // Delete the class
      await prisma.class.delete({
        where: { id }
      });

      return res.json({
        status: "success",
        message: "Class deleted successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
