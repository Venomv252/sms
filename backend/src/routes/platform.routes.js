import { Router } from "express";
import os from "node:os";
import { monitorEventLoopDelay } from "node:perf_hooks";
import bcrypt from "bcrypt";
import { randomBytes, randomInt } from "node:crypto";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";
import config from "../config/config.js";
import auditLog from "../services/auditLog.service.js";

const router = Router();
router.use(auth);

const eventLoopMonitor = monitorEventLoopDelay({ resolution: 20 });
eventLoopMonitor.enable();

// ============================================================
// SUPER ADMIN: DASHBOARD STATS (OPTIMIZED)
// ============================================================

router.get(
  "/superadmin/dashboard/stats",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      // Run all counts in parallel for performance
      const [
        totalSchools,
        totalDirectors,
        totalStudents,
        totalTeachers,
        topSchools,
        recentSchools,
      ] = await Promise.all([
        // Total schools count
        prisma.school.count(),

        // Total directors count
        prisma.user.count({
          where: { role: "DIRECTOR" },
        }),

        // Total students across all schools
        prisma.student.count(),

        // Total teachers across all schools
        prisma.user.count({
          where: { role: "TEACHER" },
        }),

        // Top 3 schools by user count
        prisma.school.findMany({
          take: 3,
          select: {
            id: true,
            name: true,
            code: true,
            _count: {
              select: {
                users: true,
              },
            },
          },
          orderBy: {
            users: {
              _count: "desc",
            },
          },
        }),

        // 2 most recently created schools
        prisma.school.findMany({
          take: 2,
          select: {
            id: true,
            name: true,
            code: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
      ]);

      // Get revenue stats only if there are payments (skip if zero)
      let revenue = {
        total: 0,
        collected: 0,
        pending: 0,
        overdue: 0,
      };

      const paymentCount = await prisma.feePayment.count();

      if (paymentCount > 0) {
        // Only fetch revenue if there are payments
        const [paidRev, pendingRev, overdueRev] = await Promise.all([
          prisma.feePayment.aggregate({
            _sum: { amount: true },
            where: { status: "PAID" },
          }),
          prisma.feePayment.aggregate({
            _sum: { amount: true },
            where: { status: { in: ["PENDING", "PARTIAL"] } },
          }),
          prisma.feePayment.aggregate({
            _sum: { amount: true },
            where: { status: "OVERDUE" },
          }),
        ]);

        revenue = {
          total: Number(paidRev._sum.amount || 0) + Number(pendingRev._sum.amount || 0) + Number(overdueRev._sum.amount || 0),
          collected: Number(paidRev._sum.amount || 0),
          pending: Number(pendingRev._sum.amount || 0),
          overdue: Number(overdueRev._sum.amount || 0),
        };
      }

      res.json({
        data: {
          overview: {
            totalSchools,
            totalDirectors,
            totalStudents,
            totalTeachers,
            totalUsers: totalStudents + totalTeachers + totalDirectors, // Calculate instead of querying
            totalPayments: paymentCount,
          },
          revenue,
          topSchools: topSchools.map((school) => ({
            id: school.id,
            name: school.name,
            code: school.code,
            userCount: school._count.users,
          })),
          recentSchools: recentSchools.map((school) => ({
            id: school.id,
            name: school.name,
            code: school.code,
            createdAt: school.createdAt,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: DASHBOARD STATS (OPTIMIZED)
// ============================================================

router.get(
  "/director/dashboard/stats",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const directorId = req.user.id;

      // Get assigned schools count
      const assignedSchools = await prisma.directorSchool.count({
        where: { directorId },
      });

      if (assignedSchools === 0) {
        return res.json({
          data: {
            overview: {
              totalSchools: 0,
              totalStudents: 0,
              totalTeachers: 0,
              totalStaff: 0,
              totalUsers: 0,
            },
            schools: [],
          },
        });
      }

      // Get school IDs for this director
      const schoolLinks = await prisma.directorSchool.findMany({
        where: { directorId },
        select: { schoolId: true },
      });

      const schoolIds = schoolLinks.map((link) => link.schoolId);

      // Run counts in parallel
      const [totalStudents, totalTeachers, totalPrincipals, totalUsers, schools] =
        await Promise.all([
          // Total students in assigned schools
          prisma.student.count({
            where: {
              user: {
                schoolId: { in: schoolIds },
              },
            },
          }),

          // Total teachers in assigned schools
          prisma.user.count({
            where: {
              schoolId: { in: schoolIds },
              role: "TEACHER",
            },
          }),

          // Total principals in assigned schools
          prisma.user.count({
            where: {
              schoolId: { in: schoolIds },
              role: "PRINCIPAL",
            },
          }),

          // Total users in assigned schools
          prisma.user.count({
            where: {
              schoolId: { in: schoolIds },
            },
          }),

          // Basic school info with counts
          prisma.school.findMany({
            where: {
              id: { in: schoolIds },
            },
            select: {
              id: true,
              name: true,
              code: true,
              address: true,
              createdAt: true,
              _count: {
                select: {
                  users: true,
                },
              },
            },
            orderBy: {
              name: "asc",
            },
          }),
        ]);

      // Get student counts per school
      const schoolsWithCounts = await Promise.all(
        schools.map(async (school) => {
          const [studentCount, teacherCount, staffCount, activeNotices] = await Promise.all([
            // Student count
            prisma.student.count({
              where: {
                user: {
                  schoolId: school.id,
                },
              },
            }),
            // Teacher count
            prisma.user.count({
              where: {
                schoolId: school.id,
                role: "TEACHER",
              },
            }),
            // Staff count (all non-student roles)
            prisma.user.count({
              where: {
                schoolId: school.id,
                role: { in: ["TEACHER", "PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "DRIVER"] },
              },
            }),
            // Active notices
            prisma.notice.count({
              where: {
                schoolId: school.id,
                isActive: true,
              },
            }),
          ]);

          return {
            id: school.id,
            name: school.name,
            code: school.code,
            address: school.address,
            createdAt: school.createdAt,
            userCount: school._count.users,
            studentCount,
            students: studentCount, // Alias for consistency
            staff: staffCount,
            staffCount, // Alias for consistency
            teachers: teacherCount,
            activeNotices,
            attendanceRate: null, // Set to null, can be calculated later if needed
          };
        })
      );

      const totalStaff = totalTeachers + totalPrincipals;

      res.json({
        data: {
          overview: {
            totalSchools: assignedSchools,
            totalStudents,
            totalTeachers,
            totalStaff,
            totalUsers,
          },
          schools: schoolsWithCounts,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Permanently removes a school's tenant-owned data.
 *
 * All operations run inside the caller's Prisma transaction.
 * Cross-school relationships are checked before deletion to prevent
 * accidentally deleting another school's records.
 */
async function deleteSchoolAndData(tx, schoolId) {
  const school = await tx.school.findUnique({
    where: { id: schoolId },
    select: { id: true, name: true },
  });

  if (!school) {
    const error = new Error("School not found");
    error.statusCode = 404;
    throw error;
  }

  const users = await tx.user.findMany({
    where: { schoolId },
    select: { id: true },
  });

  const userIds = users.map(({ id }) => id);

  const teachers = userIds.length
    ? await tx.teacher.findMany({
      where: { userId: { in: userIds } },
      select: { id: true },
    })
    : [];

  const teacherIds = teachers.map(({ id }) => id);

  const students = userIds.length
    ? await tx.student.findMany({
      where: { userId: { in: userIds } },
      select: { id: true },
    })
    : [];

  const studentIds = students.map(({ id }) => id);

  const subjects = teacherIds.length
    ? await tx.subject.findMany({
      where: { teacherId: { in: teacherIds } },
      select: { id: true },
    })
    : [];

  const subjectIds = subjects.map(({ id }) => id);

  const classes =
    teacherIds.length || subjectIds.length
      ? await tx.class.findMany({
        where: {
          OR: [
            ...(teacherIds.length
              ? [{ teacherId: { in: teacherIds } }]
              : []),
            ...(subjectIds.length
              ? [{ subjectId: { in: subjectIds } }]
              : []),
          ],
        },
        select: {
          id: true,
          teacherId: true,
          subjectId: true,
        },
      })
      : [];

  const classIds = classes.map(({ id }) => id);

  // Prevent deleting classes linked to another school's teacher or subject.
  const hasCrossSchoolClassLink = classes.some(
    (item) =>
      !teacherIds.includes(item.teacherId) ||
      !subjectIds.includes(item.subjectId)
  );

  if (hasCrossSchoolClassLink) {
    const error = new Error(
      "This school has class records linked to another school's teacher or subject. Correct those cross-school links before deleting the school."
    );
    error.statusCode = 409;
    throw error;
  }

  const homeworks =
    classIds.length || subjectIds.length
      ? await tx.homework.findMany({
        where: {
          OR: [
            ...(classIds.length
              ? [{ classId: { in: classIds } }]
              : []),
            ...(subjectIds.length
              ? [{ subjectId: { in: subjectIds } }]
              : []),
          ],
        },
        select: { id: true },
      })
      : [];

  const homeworkIds = homeworks.map(({ id }) => id);

  // Protect results belonging to students in other schools.
  if (subjectIds.length) {
    const foreignResult = await tx.result.findFirst({
      where: {
        subjectId: { in: subjectIds },
        student: {
          user: {
            schoolId: { not: schoolId },
          },
        },
      },
      select: { id: true },
    });

    if (foreignResult) {
      const error = new Error(
        "This school has subject results belonging to students in another school. Resolve those cross-school links before deletion."
      );
      error.statusCode = 409;
      throw error;
    }
  }

  // Protect homework submissions belonging to students in other schools.
  if (homeworkIds.length) {
    const foreignSubmission = await tx.homeworkSubmission.findFirst({
      where: {
        homeworkId: { in: homeworkIds },
        student: {
          user: {
            schoolId: { not: schoolId },
          },
        },
      },
      select: { id: true },
    });

    if (foreignSubmission) {
      const error = new Error(
        "This school has homework submissions belonging to students in another school. Resolve those cross-school links before deletion."
      );
      error.statusCode = 409;
      throw error;
    }
  }

  // Remove homework and results before deleting their related records.
  const resultConditions = [
    ...(studentIds.length
      ? [{ studentId: { in: studentIds } }]
      : []),
    ...(subjectIds.length
      ? [{ subjectId: { in: subjectIds } }]
      : []),
  ];

  const [deletedHomework, deletedResults] = await Promise.all([
    homeworkIds.length
      ? tx.homework.deleteMany({
        where: { id: { in: homeworkIds } },
      })
      : Promise.resolve({ count: 0 }),

    resultConditions.length
      ? tx.result.deleteMany({
        where: { OR: resultConditions },
      })
      : Promise.resolve({ count: 0 }),
  ]);

  // Class deletion cascades attendance and timetable rows.
  const deletedClasses = classIds.length
    ? await tx.class.deleteMany({
      where: { id: { in: classIds } },
    })
    : { count: 0 };

  // Delete subjects before teachers because Subject references Teacher.
  const deletedSubjects = subjectIds.length
    ? await tx.subject.deleteMany({
      where: { id: { in: subjectIds } },
    })
    : { count: 0 };

  const deletedTeachers = teacherIds.length
    ? await tx.teacher.deleteMany({
      where: { id: { in: teacherIds } },
    })
    : { count: 0 };

  // User deletion cascades student/profile data, parent links, notes,
  // doubts/comments, leave requests and other user-owned records.
  const deletedUsers = userIds.length
    ? await tx.user.deleteMany({
      where: { id: { in: userIds } },
    })
    : { count: 0 };

  // School deletion cascades notices and DirectorSchool assignments.
  await tx.school.delete({
    where: { id: schoolId },
  });

  return {
    schoolId,
    deleted: {
      users: deletedUsers.count,
      teachers: deletedTeachers.count,
      students: studentIds.length,
      subjects: deletedSubjects.count,
      classes: deletedClasses.count,
      homework: deletedHomework.count,
      results: deletedResults.count,
    },
  };
}

// ============================================================
// SUPER ADMIN: SCHOOLS
// ============================================================

router.get("/schools", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const schools = await prisma.school.findMany({
      include: {
        directorLinks: {
          include: {
            director: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { name: "asc" },
    });

    // Aggregate fee records only; no student-level records are returned.
    const payments = await prisma.feePayment.findMany({
      select: {
        amount: true,
        status: true,
        student: {
          select: {
            user: {
              select: { schoolId: true },
            },
          },
        },
      },
    });

    const revenueBySchool = new Map();

    for (const payment of payments) {
      const schoolId = payment.student?.user?.schoolId;
      if (!schoolId) continue;

      const current = revenueBySchool.get(schoolId) || {
        collected: 0,
        pending: 0,
        overdue: 0,
      };

      const amount = Number(payment.amount || 0);

      if (payment.status === "PAID") current.collected += amount;

      if (
        payment.status === "PENDING" ||
        payment.status === "PARTIAL"
      ) {
        current.pending += amount;
      }

      if (payment.status === "OVERDUE") {
        current.overdue += amount;
      }

      revenueBySchool.set(schoolId, current);
    }

    const data = await Promise.all(
      schools.map(async (school) => {
        const [students, paymentCount] = await Promise.all([
          prisma.student.count({
            where: {
              user: { schoolId: school.id },
            },
          }),

          prisma.feePayment.count({
            where: {
              student: {
                user: { schoolId: school.id },
              },
            },
          }),
        ]);

        const revenue = revenueBySchool.get(school.id) || {
          collected: 0,
          pending: 0,
          overdue: 0,
        };

        return {
          id: school.id,
          name: school.name,
          code: school.code,
          address: school.address,
          createdAt: school.createdAt,
          userCount: school._count.users,
          studentCount: students,
          paymentCount,
          revenue,
          directors: school.directorLinks.map(
            ({ director }) => director
          ),
        };
      })
    );

    res.json({ data });
  } catch (error) {
    next(error);
  }
});

// ============================================================
// SUPER ADMIN: DIRECTORS
// ============================================================

router.get("/directors", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const directors = await prisma.user.findMany({
      where: { role: "DIRECTOR" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
        email: true,
        createdAt: true,
        ownedSchools: {
          include: {
            school: {
              select: {
                id: true,
                name: true,
                code: true,
                address: true,
                createdAt: true,
              },
            },
          },
        },
      },
      orderBy: [
        { firstName: "asc" },
        { lastName: "asc" },
      ],
    });

    res.json({ data: directors });
  } catch (error) {
    next(error);
  }
});

router.post("/directors", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const {
      email,
      firstName,
      lastName,
      schoolIds = [],
      username,
      temporaryPassword,
    } = req.body ?? {};

    if (
      ![email, firstName, lastName, username, temporaryPassword].every(
        (v) => typeof v === "string" && v.trim()
      )
    ) {
      return res.status(400).json({
        message:
          "First name, last name, email, username, and temporary password are required",
      });
    }

    if (temporaryPassword.length < 8 || temporaryPassword.length > 72) {
      return res.status(400).json({
        message: "Password must be between 8 and 72 characters",
      });
    }

    if (
      !Array.isArray(schoolIds) ||
      schoolIds.some((id) => typeof id !== "string")
    ) {
      return res.status(400).json({
        message: "schoolIds must be an array of school IDs",
      });
    }

    if (schoolIds.length === 0) {
      return res.status(400).json({
        message: "Assign at least one school to this Director",
      });
    }

    const uniqueSchoolIds = [...new Set(schoolIds)];
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    // Check if username already exists
    const existingUser = await prisma.user.findUnique({
      where: { username: normalizedUsername }
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Username already exists",
      });
    }

    const tempPassword = temporaryPassword.trim();

    const director = await prisma.$transaction(async (tx) => {
      if (uniqueSchoolIds.length) {
        const count = await tx.school.count({
          where: {
            id: { in: uniqueSchoolIds },
          },
        });

        if (count !== uniqueSchoolIds.length) {
          const error = new Error(
            "One or more selected schools no longer exist. Refresh and try again."
          );
          error.statusCode = 400;
          throw error;
        }
      }

      const created = await tx.user.create({
        data: {
          email: normalizedEmail,
          username: normalizedUsername,
          password: await bcrypt.hash(
            tempPassword,
            config.bcrypt.saltRounds
          ),
          role: "DIRECTOR",
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      if (uniqueSchoolIds.length) {
        await tx.directorSchool.createMany({
          data: uniqueSchoolIds.map((schoolId) => ({
            directorId: created.id,
            schoolId,
          })),
        });
      }

      // Audit log - Director creation
      await auditLog.logDirectorCreate(req, created, uniqueSchoolIds, tx);

      return created;
    });

    res.status(201).json({
      data: {
        director,
        credentials: {
          username: normalizedUsername,
          password: tempPassword,
          message: "⚠️ Store these credentials securely. The password will not be shown again."
        }
      }
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Email or username already exists",
      });
    }

    next(error);
  }
});

// ============================================================
// SUPER ADMIN: CREATE SCHOOL
// ============================================================

router.post("/schools", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const onboardingSetting = await prisma.platformSetting.findUnique({ where: { key: "allowNewSchools" } });
    if (onboardingSetting?.value === false) {
      return res.status(403).json({ message: "New school creation is disabled in Platform Settings." });
    }
    const { name, code, address = "" } = req.body ?? {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "School name is required",
      });
    }

    if (
      typeof code !== "string" ||
      !/^[A-Za-z0-9_-]{3,24}$/.test(code.trim())
    ) {
      return res.status(400).json({
        message:
          "School code must be 3–24 characters (letters, numbers, _ or -)",
      });
    }

    if (typeof address !== "string") {
      return res.status(400).json({
        message: "Address must be a string",
      });
    }

    const school = await prisma.school.create({
      data: {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        address: address.trim() || null,
      },
    });

    // Audit log - School creation
    await auditLog.logSchoolCreate(req, school);

    res.status(201).json({ data: school });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "A school with this code already exists",
      });
    }

    next(error);
  }
});

// ============================================================
// SUPER ADMIN: UPDATE SCHOOL
// ============================================================

router.patch(
  "/schools/:schoolId",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { name, code, address } = req.body ?? {};
      
      // Fetch the existing school for audit log
      const existingSchool = await prisma.school.findUnique({
        where: { id: req.params.schoolId },
      });

      if (!existingSchool) {
        return res.status(404).json({
          message: "School not found",
        });
      }

      const data = {};

      if (typeof name === "string") {
        if (!name.trim()) {
          return res.status(400).json({
            message: "School name cannot be empty",
          });
        }

        data.name = name.trim();
      }

      if (typeof code === "string") {
        const value = code.trim().toUpperCase();

        if (!/^[A-Z0-9_-]{3,24}$/.test(value)) {
          return res.status(400).json({
            message: "Invalid school code",
          });
        }

        data.code = value;
      }

      if (typeof address === "string" || address === null) {
        data.address =
          typeof address === "string"
            ? address.trim() || null
            : null;
      }

      if (!Object.keys(data).length) {
        return res.status(400).json({
          message: "No valid school fields supplied",
        });
      }

      const updatedSchool = await prisma.school.update({
        where: { id: req.params.schoolId },
        data,
      });

      // Audit log - School update
      await auditLog.logSchoolUpdate(req, existingSchool, updatedSchool);

      res.json({ data: updatedSchool });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "School code already exists",
        });
      }

      if (error.code === "P2025") {
        return res.status(404).json({
          message: "School not found",
        });
      }

      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: DELETE SCHOOL AND ITS DATA
// ============================================================

router.delete(
  "/schools/:schoolId",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      // Fetch school details before deletion for audit log
      const schoolToDelete = await prisma.school.findUnique({
        where: { id: req.params.schoolId },
        select: { id: true, name: true, code: true, address: true },
      });

      if (!schoolToDelete) {
        return res.status(404).json({
          message: "School not found",
        });
      }

      const summary = await prisma.$transaction(
        async (tx) => {
          const result = await deleteSchoolAndData(tx, req.params.schoolId);
          
          // Audit log - School deletion
          await auditLog.logSchoolDelete(req, schoolToDelete, result, tx);

          return result;
        },
        { timeout: 30000 }
      );

      res.json({
        message:
          "School and all school-owned records deleted successfully",
        data: summary,
      });
    } catch (error) {
      if (
        error.statusCode === 404 ||
        error.statusCode === 409
      ) {
        return res.status(error.statusCode).json({
          message: error.message,
        });
      }

      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: UPDATE DIRECTOR
// ============================================================

router.patch(
  "/directors/:directorId",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const existingDirector = await prisma.user.findFirst({
        where: {
          id: req.params.directorId,
          role: "DIRECTOR",
        },
        select: { 
          id: true, 
          firstName: true,
          lastName: true,
          username: true,
          email: true,
          ownedSchools: { select: { schoolId: true } },
        },
      });

      if (!existingDirector) {
        return res.status(404).json({
          message: "Director not found",
        });
      }

      const {
        firstName,
        lastName,
        username,
        email,
        schoolIds,
      } = req.body ?? {};

      const data = {};

      if (typeof firstName === "string") {
        if (!firstName.trim()) {
          return res.status(400).json({
            message: "First name cannot be empty",
          });
        }

        data.firstName = firstName.trim();
      }

      if (typeof lastName === "string") {
        if (!lastName.trim()) {
          return res.status(400).json({
            message: "Last name cannot be empty",
          });
        }

        data.lastName = lastName.trim();
      }

      if (typeof username === "string") {
        const value = username.trim().toLowerCase();

        if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(value)) {
          return res.status(400).json({
            message: "Invalid username",
          });
        }

        data.username = value;
      }

      if (typeof email === "string") {
        const value = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return res.status(400).json({
            message: "Invalid email",
          });
        }

        data.email = value;
      }

      if (
        schoolIds !== undefined &&
        (!Array.isArray(schoolIds) ||
          schoolIds.some((id) => typeof id !== "string"))
      ) {
        return res.status(400).json({
          message: "schoolIds must be an array of school IDs",
        });
      }

      if (!Object.keys(data).length && schoolIds === undefined) {
        return res.status(400).json({
          message: "No changes supplied",
        });
      }

      const director = await prisma.$transaction(async (tx) => {
        if (Object.keys(data).length) {
          await tx.user.update({
            where: { id: existingDirector.id },
            data,
          });
        }

        if (schoolIds !== undefined) {
          const uniqueSchoolIds = [...new Set(schoolIds)];

          if (uniqueSchoolIds.length) {
            const count = await tx.school.count({
              where: {
                id: { in: uniqueSchoolIds },
              },
            });

            if (count !== uniqueSchoolIds.length) {
              const error = new Error(
                "One or more selected schools no longer exist. Refresh and try again."
              );
              error.statusCode = 400;
              throw error;
            }
          }

          await tx.directorSchool.deleteMany({
            where: { directorId: existingDirector.id },
          });

          if (uniqueSchoolIds.length) {
            await tx.directorSchool.createMany({
              data: uniqueSchoolIds.map((schoolId) => ({
                directorId: existingDirector.id,
                schoolId,
              })),
            });
          }
        }

        const updatedDirector = await tx.user.findUnique({
          where: { id: existingDirector.id },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            email: true,
            role: true,
          },
        });

        // Audit log - Director update
        await auditLog.logDirectorUpdate(
          req, 
          existingDirector, 
          updatedDirector, 
          existingDirector.ownedSchools.map(s => s.schoolId),
          schoolIds,
          tx
        );

        return updatedDirector;
      });

      res.json({ data: director });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "Email or username already exists",
        });
      }

      next(error);
    }
  }
);

// ============================================================
// SUPER ADMIN: DELETE DIRECTOR
// ============================================================

router.delete(
  "/directors/:directorId",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const director = await prisma.user.findFirst({
        where: {
          id: req.params.directorId,
          role: "DIRECTOR",
        },
        select: { 
          id: true,
          firstName: true,
          lastName: true,
          username: true,
          email: true,
        },
      });

      if (!director) {
        return res.status(404).json({
          message: "Director not found",
        });
      }

      await prisma.user.delete({
        where: { id: director.id },
      });

      // Audit log - Director deletion
      await auditLog.logDirectorDelete(req, director);

      res.json({
        message:
          "Director deleted and school assignments removed",
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: GET ASSIGNED SCHOOLS
// ============================================================

router.get(
  "/director/schools",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const schools = await prisma.school.findMany({
        where: {
          directorLinks: {
            some: { directorId: req.user.id },
          },
        },
        include: {
          _count: {
            select: {
              users: true,
              notices: true,
            },
          },
        },
        orderBy: { name: "asc" },
      });

      res.json({ data: schools });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: CREATE SCHOOL
// ============================================================

router.post(
  "/director/schools",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { name, code, address } = req.body ?? {};

      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "School name is required",
        });
      }

      if (
        typeof code !== "string" ||
        !/^[A-Z0-9_-]{3,24}$/.test(code.trim().toUpperCase())
      ) {
        return res.status(400).json({
          message:
            "School code must be 3–24 letters, numbers, hyphens or underscores",
        });
      }

      const school = await prisma.$transaction(async (tx) => {
        const created = await tx.school.create({
          data: {
            name: name.trim(),
            code: code.trim().toUpperCase(),
            address:
              typeof address === "string" && address.trim()
                ? address.trim()
                : null,
          },
        });

        await tx.directorSchool.create({
          data: {
            directorId: req.user.id,
            schoolId: created.id,
          },
        });

        return created;
      });

      res.status(201).json({ data: school });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "A school with this code already exists",
        });
      }

      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: UPDATE ASSIGNED SCHOOL
// ============================================================

router.patch(
  "/director/schools/:schoolId",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const link = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId: req.params.schoolId,
          },
        },
      });

      if (!link) {
        return res.status(404).json({
          message: "School not found in your portfolio",
        });
      }

      const { name, code, address } = req.body ?? {};
      const data = {};

      if (typeof name === "string") {
        if (!name.trim()) {
          return res.status(400).json({
            message: "School name cannot be empty",
          });
        }

        data.name = name.trim();
      }

      if (typeof code === "string") {
        const value = code.trim().toUpperCase();

        if (!/^[A-Z0-9_-]{3,24}$/.test(value)) {
          return res.status(400).json({
            message: "Invalid school code",
          });
        }

        data.code = value;
      }

      if (typeof address === "string" || address === null) {
        data.address =
          typeof address === "string"
            ? address.trim() || null
            : null;
      }

      if (!Object.keys(data).length) {
        return res.status(400).json({
          message: "No valid school fields supplied",
        });
      }

      res.json({
        data: await prisma.school.update({
          where: { id: req.params.schoolId },
          data,
        }),
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          message: "School code already exists",
        });
      }

      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: DELETE ASSIGNED SCHOOL
// ============================================================

router.delete(
  "/director/schools/:schoolId",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const summary = await prisma.$transaction(
        async (tx) => {
          const assignment = await tx.directorSchool.findUnique({
            where: {
              directorId_schoolId: {
                directorId: req.user.id,
                schoolId: req.params.schoolId,
              },
            },
            select: { schoolId: true },
          });

          if (!assignment) {
            const error = new Error(
              "School not found in your portfolio"
            );
            error.statusCode = 404;
            throw error;
          }

          return deleteSchoolAndData(tx, assignment.schoolId);
        },
        { timeout: 30000 }
      );

      res.json({
        message:
          "School and all school-owned records deleted successfully",
        data: summary,
      });
    } catch (error) {
      if (
        error.statusCode === 404 ||
        error.statusCode === 409
      ) {
        return res.status(error.statusCode).json({
          message: error.message,
        });
      }

      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: OVERVIEW
// ============================================================

router.get(
  "/director/overview",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const links = await prisma.directorSchool.findMany({
        where: { directorId: req.user.id },
        include: {
          school: {
            select: {
              id: true,
              name: true,
              code: true,
              address: true,
              createdAt: true,
            },
          },
        },
      });

      const schools = await Promise.all(
        links.map(async ({ school }) => {
          const schoolUser = { schoolId: school.id };

          const [
            users,
            students,
            teachers,
            principals,
            management,
            accountants,
            drivers,
            activeNotices,
            attendanceTotal,
            attendancePresent,
          ] = await Promise.all([
            prisma.user.count({
              where: schoolUser,
            }),

            prisma.student.count({
              where: { user: schoolUser },
            }),

            prisma.user.count({
              where: {
                ...schoolUser,
                role: "TEACHER",
              },
            }),

            prisma.user.count({
              where: {
                ...schoolUser,
                role: "PRINCIPAL",
              },
            }),

            prisma.user.count({
              where: {
                ...schoolUser,
                role: "MANAGEMENT",
              },
            }),

            prisma.user.count({
              where: {
                ...schoolUser,
                role: "ACCOUNTANT",
              },
            }),

            prisma.user.count({
              where: {
                ...schoolUser,
                role: "DRIVER",
              },
            }),

            prisma.notice.count({
              where: {
                schoolId: school.id,
                isActive: true,
              },
            }),

            prisma.attendance.count({
              where: {
                student: { user: schoolUser },
              },
            }),

            prisma.attendance.count({
              where: {
                student: { user: schoolUser },
                status: "PRESENT",
              },
            }),
          ]);

          const staffCount =
            teachers +
            principals +
            management +
            accountants +
            drivers;

          const attendanceRate = attendanceTotal
            ? Number(
              (
                (attendancePresent / attendanceTotal) *
                100
              ).toFixed(1)
            )
            : null;

          return {
            ...school,
            users,
            students,
            teachers,
            principals,
            management,
            accountants,
            drivers,
            staffCount,
            activeNotices,
            attendanceRate,
          };
        })
      );

      res.json({
        data: {
          schoolCount: schools.length,
          schools,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);


// ============================================================
// DIRECTOR: SCHOOL WORKSPACE DATA
// ============================================================

router.get(
  "/director/schools/:schoolId/workspace",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;

      // Always verify ownership here; never trust a school ID from the client.
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
        select: {
          school: {
            select: {
              id: true,
              name: true,
              code: true,
              address: true,
              createdAt: true,
            },
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const school = assignment.school;
      const schoolUserWhere = { user: { schoolId } };
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [
        studentCount,
        teacherCount,
        staffCount,
        classCount,
        subjectCount,
        attendanceToday,
        attendancePresentToday,
        feeSummary,
        pendingFees,
        resultCount,
        students,
        teachers,
        principals,
        notices,
        homework,
        schedules,
      ] = await Promise.all([
        prisma.student.count({ where: schoolUserWhere }),
        prisma.teacher.count({ where: { user: { schoolId } } }),
        prisma.user.count({
          where: {
            schoolId,
            role: { in: ["PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "DRIVER"] },
          },
        }),
        prisma.class.count({
          where: { teacher: { user: { schoolId } } },
        }),
        prisma.subject.count({
          where: { teacher: { user: { schoolId } } },
        }),
        prisma.attendance.count({
          where: {
            student: schoolUserWhere,
            date: { gte: today, lt: tomorrow },
          },
        }),
        prisma.attendance.count({
          where: {
            student: schoolUserWhere,
            date: { gte: today, lt: tomorrow },
            status: "PRESENT",
          },
        }),
        prisma.feePayment.aggregate({
          where: { student: schoolUserWhere, status: "PAID" },
          _sum: { amount: true },
        }),
        prisma.feePayment.count({
          where: {
            student: schoolUserWhere,
            status: { in: ["PENDING", "OVERDUE", "PARTIAL"] },
          },
        }),
        prisma.result.count({
          where: { student: schoolUserWhere },
        }),
        prisma.student.findMany({
          where: schoolUserWhere,
          take: 8,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            rollNumber: true,
            grade: true,
            section: true,
            createdAt: true,
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        }),
        prisma.teacher.findMany({
          where: { user: { schoolId } },
          take: 8,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            employeeId: true,
            department: true,
            designation: true,
            user: { select: { firstName: true, lastName: true, email: true } },
          },
        }),
        prisma.user.findMany({
          where: { schoolId, role: "PRINCIPAL" },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            username: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
          },
        }),
        prisma.notice.findMany({
          where: { schoolId, isActive: true },
          take: 6,
          orderBy: { publishDate: "desc" },
          select: {
            id: true,
            title: true,
            content: true,
            category: true,
            priority: true,
            publishDate: true,
            expiryDate: true,
          },
        }),
        prisma.homework.findMany({
          where: { class: { teacher: { user: { schoolId } } } },
          take: 6,
          orderBy: { dueDate: "asc" },
          select: {
            id: true,
            title: true,
            dueDate: true,
            totalMarks: true,
            subject: { select: { name: true } },
            class: { select: { name: true, grade: true, section: true } },
            _count: { select: { submissions: true } },
          },
        }),
        prisma.schedule.findMany({
          where: { class: { teacher: { user: { schoolId } } } },
          take: 8,
          orderBy: [{ dayOfWeek: "asc" }, { period: "asc" }],
          select: {
            id: true,
            dayOfWeek: true,
            period: true,
            startTime: true,
            endTime: true,
            room: true,
            class: {
              select: {
                name: true,
                grade: true,
                section: true,
                subject: { select: { name: true } },
                teacher: {
                  select: {
                    user: { select: { firstName: true, lastName: true } },
                  },
                },
              },
            },
          },
        }),
      ]);

      const feeCollected = Number(feeSummary._sum.amount || 0);
      const attendanceRate = attendanceToday
        ? Number(((attendancePresentToday / attendanceToday) * 100).toFixed(1))
        : null;

      res.json({
        data: {
          school,
          stats: {
            students: studentCount,
            teachers: teacherCount,
            otherStaff: staffCount,
            classes: classCount,
            subjects: subjectCount,
            attendanceToday: attendanceToday
              ? attendanceRate
              : null,
            attendanceRecordsToday: attendanceToday,
            presentToday: attendancePresentToday,
            feeCollected,
            pendingFeeRecords: pendingFees,
            resultsPublished: resultCount,
          },
          students,
          teachers,
          principals: principals.map(p => ({
            id: p.id,
            name: `${p.firstName} ${p.lastName}`,
            email: p.email,
            username: p.username,
            createdAt: p.createdAt,
          })),
          notices,
          homework,
          schedules,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);


// ============================================================
// DIRECTOR: SCHOOL OVERVIEW (Dashboard Stats Only)
// ============================================================

router.get(
  "/director/schools/:schoolId/overview",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
        select: {
          school: {
            select: {
              id: true,
              name: true,
              code: true,
              address: true,
              createdAt: true,
            },
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const school = assignment.school;
      const schoolUserWhere = { user: { schoolId } };
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const [
        studentCount,
        teacherCount,
        staffCount,
        classCount,
        subjectCount,
        attendanceToday,
        attendancePresentToday,
        feeSummary,
        pendingFees,
        resultCount,
      ] = await Promise.all([
        prisma.student.count({ where: schoolUserWhere }),
        prisma.teacher.count({ where: { user: { schoolId } } }),
        prisma.user.count({
          where: {
            schoolId,
            role: { in: ["PRINCIPAL", "MANAGEMENT", "ACCOUNTANT", "DRIVER"] },
          },
        }),
        prisma.class.count({
          where: { teacher: { user: { schoolId } } },
        }),
        prisma.subject.count({
          where: { teacher: { user: { schoolId } } },
        }),
        prisma.attendance.count({
          where: {
            student: schoolUserWhere,
            date: { gte: today, lt: tomorrow },
          },
        }),
        prisma.attendance.count({
          where: {
            student: schoolUserWhere,
            date: { gte: today, lt: tomorrow },
            status: "PRESENT",
          },
        }),
        prisma.feePayment.aggregate({
          where: { student: schoolUserWhere, status: "PAID" },
          _sum: { amount: true },
        }),
        prisma.feePayment.count({
          where: {
            student: schoolUserWhere,
            status: { in: ["PENDING", "OVERDUE", "PARTIAL"] },
          },
        }),
        prisma.result.count({
          where: { student: schoolUserWhere },
        }),
      ]);

      const feeCollected = Number(feeSummary._sum.amount || 0);
      const attendanceRate = attendanceToday
        ? Number(((attendancePresentToday / attendanceToday) * 100).toFixed(1))
        : null;

      res.json({
        data: {
          school,
          stats: {
            students: studentCount,
            teachers: teacherCount,
            otherStaff: staffCount,
            classes: classCount,
            subjects: subjectCount,
            attendanceToday: attendanceToday ? attendanceRate : null,
            attendanceRecordsToday: attendanceToday,
            presentToday: attendancePresentToday,
            feeCollected,
            pendingFeeRecords: pendingFees,
            resultsPublished: resultCount,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: STUDENTS LIST
// ============================================================

router.get(
  "/director/schools/:schoolId/students",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { page = 1, limit = 20, search = "" } = req.query;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const schoolUserWhere = { user: { schoolId } };
      const whereClause = {
        ...schoolUserWhere,
        ...(search && {
          OR: [
            { rollNumber: { contains: search, mode: "insensitive" } },
            { user: { firstName: { contains: search, mode: "insensitive" } } },
            { user: { lastName: { contains: search, mode: "insensitive" } } },
            { user: { email: { contains: search, mode: "insensitive" } } },
          ],
        }),
      };

      const [students, total] = await Promise.all([
        prisma.student.findMany({
          where: whereClause,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            rollNumber: true,
            grade: true,
            section: true,
            createdAt: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        }),
        prisma.student.count({ where: whereClause }),
      ]);

      res.json({
        data: students,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: TEACHERS LIST
// ============================================================

router.get(
  "/director/schools/:schoolId/teachers",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { page = 1, limit = 20, search = "" } = req.query;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const whereClause = {
        user: {
          schoolId,
          ...(search && {
            OR: [
              { firstName: { contains: search, mode: "insensitive" } },
              { lastName: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }),
        },
        ...(search && {
          OR: [
            { employeeId: { contains: search, mode: "insensitive" } },
            { department: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const [teachers, total] = await Promise.all([
        prisma.teacher.findMany({
          where: whereClause,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            employeeId: true,
            department: true,
            designation: true,
            createdAt: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        }),
        prisma.teacher.count({ where: whereClause }),
      ]);

      res.json({
        data: teachers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: PRINCIPALS LIST
// ============================================================

router.get(
  "/director/schools/:schoolId/principals",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const principals = await prisma.user.findMany({
        where: { schoolId, role: "PRINCIPAL" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      res.json({
        data: principals.map((p) => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          email: p.email,
          username: p.username,
          createdAt: p.createdAt,
        })),
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: ACADEMICS (Classes, Subjects, Schedules)
// ============================================================

router.get(
  "/director/schools/:schoolId/academics",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const [classes, subjects, schedules] = await Promise.all([
        prisma.class.findMany({
          where: { teacher: { user: { schoolId } } },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            grade: true,
            section: true,
            teacher: {
              select: {
                user: { select: { firstName: true, lastName: true } },
              },
            },
            subject: { select: { name: true, code: true } },
            _count: { select: { attendance: true } },
          },
        }),
        prisma.subject.findMany({
          where: { teacher: { user: { schoolId } } },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
            teacher: {
              select: {
                user: { select: { firstName: true, lastName: true } },
              },
            },
            _count: { select: { classes: true } },
          },
        }),
        prisma.schedule.findMany({
          where: { class: { teacher: { user: { schoolId } } } },
          orderBy: [{ dayOfWeek: "asc" }, { period: "asc" }],
          select: {
            id: true,
            dayOfWeek: true,
            period: true,
            startTime: true,
            endTime: true,
            room: true,
            class: {
              select: {
                name: true,
                grade: true,
                section: true,
                subject: { select: { name: true } },
                teacher: {
                  select: {
                    user: { select: { firstName: true, lastName: true } },
                  },
                },
              },
            },
          },
        }),
      ]);

      res.json({
        data: {
          classes,
          subjects,
          schedules,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: NOTICES
// ============================================================

router.get(
  "/director/schools/:schoolId/notices",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const [notices, total] = await Promise.all([
        prisma.notice.findMany({
          where: { schoolId, isActive: true },
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          orderBy: { publishDate: "desc" },
          select: {
            id: true,
            title: true,
            content: true,
            category: true,
            priority: true,
            publishDate: true,
            expiryDate: true,

          },
        }),
        prisma.notice.count({ where: { schoolId, isActive: true } }),
      ]);

      res.json({
        data: notices,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: HOMEWORK
// ============================================================

router.get(
  "/director/schools/:schoolId/homework",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      // Verify ownership
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(404).json({
          message: "School not found in your assigned portfolio",
        });
      }

      const [homework, total] = await Promise.all([
        prisma.homework.findMany({
          where: { class: { teacher: { user: { schoolId } } } },
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          orderBy: { dueDate: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            dueDate: true,
            totalMarks: true,
            subject: { select: { name: true, code: true } },
            class: {
              select: {
                name: true,
                grade: true,
                section: true,
                teacher: {
                  select: {
                    user: { select: { firstName: true, lastName: true } },
                  },
                },
              }
            },
            _count: { select: { submissions: true } },
          },
        }),
        prisma.homework.count({
          where: { class: { teacher: { user: { schoolId } } } },
        }),
      ]);

      res.json({
        data: homework,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================================
// DIRECTOR: CREATE PRINCIPAL WITH ONE-TIME TEMPORARY CREDENTIALS
// ============================================================

router.post(
  "/director/schools/:schoolId/principal",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId } = req.params;
      const { firstName, lastName, email, username, temporaryPassword } = req.body ?? {};

      if (
        typeof firstName !== "string" || !firstName.trim() ||
        typeof lastName !== "string" || !lastName.trim() ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof username !== "string" || !username.trim() || username.trim().length < 3 ||
        typeof temporaryPassword !== "string" || !temporaryPassword.trim() || temporaryPassword.trim().length < 8
      ) {
        return res.status(400).json({
          status: "error",
          message: "Valid first name, last name, email, username (min 3 chars), and temporary password (min 8 chars) are required",
        });
      }

      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
        select: { school: { select: { id: true, name: true } } },
      });

      if (!assignment) {
        return res.status(403).json({
          status: "error",
          message: "You are not assigned to this school",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedUsername = username.trim().toLowerCase();
      const passwordHash = await bcrypt.hash(temporaryPassword.trim(), config.bcrypt.saltRounds);

      const principal = await prisma.$transaction(
        async (tx) => {
          const existingPrincipal = await tx.user.findFirst({
            where: { schoolId, role: "PRINCIPAL" },
            select: { id: true },
          });
          if (existingPrincipal) {
            const error = new Error("This school already has a principal assigned");
            error.statusCode = 409;
            throw error;
          }

          // Check if username is taken
          const usernameTaken = await tx.user.findUnique({
            where: { username: normalizedUsername },
          });
          if (usernameTaken) {
            const error = new Error("This username is already taken");
            error.statusCode = 409;
            throw error;
          }

          // Check if email is taken
          const emailTaken = await tx.user.findUnique({
            where: { email: normalizedEmail },
          });
          if (emailTaken) {
            const error = new Error("This email is already taken");
            error.statusCode = 409;
            throw error;
          }

          return tx.user.create({
            data: {
              email: normalizedEmail,
              username: normalizedUsername,
              password: passwordHash,
              role: "PRINCIPAL",
              schoolId,
              firstName: firstName.trim(),
              lastName: lastName.trim(),
            },
            select: {
              id: true,
              email: true,
              username: true,
              firstName: true,
              lastName: true,
              role: true,
              school: { select: { name: true } },
            },
          });
        },
        { isolationLevel: "Serializable" },
      );

      return res.status(201).json({
        status: "success",
        message: "Principal account created. Copy these credentials now; the password cannot be retrieved later.",
        data: {
          principal: {
            id: principal.id,
            name: `${principal.firstName} ${principal.lastName}`,
            email: principal.email,
            role: principal.role,
            schoolName: principal.school.name,
          },
          credentials: { username: normalizedUsername, temporaryPassword: temporaryPassword.trim() },
        },
      });
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          status: "error",
          message: error.message,
        });
      }
      if (error.code === "P2002") {
        return res.status(409).json({
          status: "error",
          message: "An account with this email or username already exists.",
        });
      }
      if (error.code === "P2034") {
        return res.status(409).json({
          status: "error",
          message: "A concurrent account change occurred. Please retry.",
        });
      }
      next(error);
    }
  },
);

// ============================================================
// DIRECTOR: UPDATE PRINCIPAL
// ============================================================

router.patch(
  "/director/schools/:schoolId/principal/:principalId",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId, principalId } = req.params;
      const { firstName, lastName, email } = req.body ?? {};

      if (
        typeof firstName !== "string" || !firstName.trim() ||
        typeof lastName !== "string" || !lastName.trim() ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({
          status: "error",
          message: "Valid first name, last name, and email are required",
        });
      }

      // Verify director has access to this school
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(403).json({
          status: "error",
          message: "You are not assigned to this school",
        });
      }

      // Verify principal belongs to this school
      const existingPrincipal = await prisma.user.findFirst({
        where: {
          id: principalId,
          schoolId,
          role: "PRINCIPAL",
        },
      });

      if (!existingPrincipal) {
        return res.status(404).json({
          status: "error",
          message: "Principal not found in this school",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Check if email is taken by another user
      if (normalizedEmail !== existingPrincipal.email) {
        const emailTaken = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (emailTaken) {
          return res.status(409).json({
            status: "error",
            message: "This email is already taken by another user",
          });
        }
      }

      // Update principal
      const updatedPrincipal = await prisma.user.update({
        where: { id: principalId },
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: normalizedEmail,
        },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
        },
      });

      return res.json({
        status: "success",
        message: "Principal account updated successfully",
        data: {
          principal: {
            id: updatedPrincipal.id,
            name: `${updatedPrincipal.firstName} ${updatedPrincipal.lastName}`,
            email: updatedPrincipal.email,
            username: updatedPrincipal.username,
          },
        },
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          status: "error",
          message: "This email is already taken",
        });
      }
      next(error);
    }
  },
);

// ============================================================
// DIRECTOR: DELETE PRINCIPAL
// ============================================================

router.delete(
  "/director/schools/:schoolId/principal/:principalId",
  allowRoles("DIRECTOR"),
  async (req, res, next) => {
    try {
      const { schoolId, principalId } = req.params;

      // Verify director has access to this school
      const assignment = await prisma.directorSchool.findUnique({
        where: {
          directorId_schoolId: {
            directorId: req.user.id,
            schoolId,
          },
        },
      });

      if (!assignment) {
        return res.status(403).json({
          status: "error",
          message: "You are not assigned to this school",
        });
      }

      // Verify principal belongs to this school
      const existingPrincipal = await prisma.user.findFirst({
        where: {
          id: principalId,
          schoolId,
          role: "PRINCIPAL",
        },
      });

      if (!existingPrincipal) {
        return res.status(404).json({
          status: "error",
          message: "Principal not found in this school",
        });
      }

      // Delete the principal
      await prisma.user.delete({
        where: { id: principalId },
      });

      return res.json({
        status: "success",
        message: "Principal account deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);

// ============================================================
// SUPER ADMIN: COMPANY EMPLOYEES (ERP PLATFORM STAFF)
// ============================================================

/**
 * GET /platform/company-employees/stats
 * Get company employee statistics
 * SUPER_ADMIN only - Salary data is sensitive
 */
router.get(
  "/company-employees/stats",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const [
        totalEmployees,
        activeEmployees,
        byRole,
        byDepartment,
        salaryStats,
      ] = await Promise.all([
        // Total employees count
        prisma.companyEmployee.count(),

        // Active employees count
        prisma.companyEmployee.count({
          where: { isActive: true },
        }),

        // Group by role
        prisma.companyEmployee.groupBy({
          by: ["role"],
          _count: { id: true },
          _sum: { monthlySalary: true },
        }),

        // Group by department
        prisma.companyEmployee.groupBy({
          by: ["department"],
          _count: { id: true },
          _sum: { monthlySalary: true },
        }),

        // Salary aggregates
        prisma.companyEmployee.aggregate({
          _sum: { monthlySalary: true },
          _avg: { monthlySalary: true },
          where: { isActive: true },
        }),
      ]);

      const inactiveEmployees = totalEmployees - activeEmployees;
      const totalMonthlySalary = Number(salaryStats._sum.monthlySalary || 0);
      const averageMonthlySalary = Number(salaryStats._avg.monthlySalary || 0);
      const totalAnnualSalary = totalMonthlySalary * 12;

      res.json({
        status: "success",
        data: {
          overview: {
            totalEmployees,
            activeEmployees,
            inactiveEmployees,
            totalMonthlySalary,
            totalAnnualSalary,
            averageMonthlySalary,
          },
          byRole: byRole.map((r) => ({
            role: r.role,
            count: r._count.id,
            totalSalary: Number(r._sum.monthlySalary || 0),
          })),
          byDepartment: byDepartment.map((d) => ({
            department: d.department,
            count: d._count.id,
            totalSalary: Number(d._sum.monthlySalary || 0),
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /platform/company-employees
 * Get company employees with filters, search, and pagination
 * SUPER_ADMIN only
 */
router.get(
  "/company-employees",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const {
        page = 1,
        limit = 20,
        search = "",
        role,
        department,
        status,
        sortBy = "joiningDate",
        sortOrder = "desc",
      } = req.query;

      const where = {
        ...(role && { role }),
        ...(department && { department }),
        ...(status && { isActive: status === "active" }),
        ...(search && {
          OR: [
            { employeeId: { contains: search, mode: "insensitive" } },
            { fullName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      // Validate sort field
      const validSortFields = ["joiningDate", "monthlySalary", "fullName"];
      const orderByField = validSortFields.includes(sortBy)
        ? sortBy
        : "joiningDate";
      const orderByDirection =
        sortOrder === "asc" ? "asc" : "desc";

      const [employees, total] = await Promise.all([
        prisma.companyEmployee.findMany({
          where,
          skip: (parseInt(page) - 1) * parseInt(limit),
          take: parseInt(limit),
          orderBy: { [orderByField]: orderByDirection },
        }),
        prisma.companyEmployee.count({ where }),
      ]);

      res.json({
        status: "success",
        data: {
          employees: employees.map((e) => ({
            id: e.id,
            employeeId: e.employeeId,
            fullName: e.fullName,
            email: e.email,
            phone: e.phone,
            role: e.role,
            department: e.department,
            joiningDate: e.joiningDate,
            employmentType: e.employmentType,
            monthlySalary: Number(e.monthlySalary),
            isActive: e.isActive,
            createdAt: e.createdAt,
          })),
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / parseInt(limit)),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /platform/company-employees
 * Create a new company employee
 * SUPER_ADMIN only
 */
router.post(
  "/company-employees",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const {
        employeeId,
        fullName,
        email,
        phone,
        role,
        department,
        joiningDate,
        employmentType,
        monthlySalary,
        isActive = true,
      } = req.body ?? {};

      // Validation
      if (
        !employeeId?.trim() ||
        !fullName?.trim() ||
        !email?.trim() ||
        !role?.trim() ||
        !department?.trim() ||
        !joiningDate ||
        !employmentType?.trim() ||
        monthlySalary === undefined ||
        monthlySalary === null
      ) {
        return res.status(400).json({
          status: "error",
          message:
            "Employee ID, full name, email, role, department, joining date, employment type, and monthly salary are required",
        });
      }

      // Validate email format
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({
          status: "error",
          message: "Invalid email format",
        });
      }

      // Validate salary is positive
      const salaryValue = parseFloat(monthlySalary);
      if (isNaN(salaryValue) || salaryValue < 0) {
        return res.status(400).json({
          status: "error",
          message: "Monthly salary must be a positive number",
        });
      }

      // Validate employment type
      const validTypes = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"];
      if (!validTypes.includes(employmentType.trim())) {
        return res.status(400).json({
          status: "error",
          message: `Employment type must be one of: ${validTypes.join(", ")}`,
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedEmployeeId = employeeId.trim().toUpperCase();

      const employee = await prisma.companyEmployee.create({
        data: {
          employeeId: normalizedEmployeeId,
          fullName: fullName.trim(),
          email: normalizedEmail,
          phone: phone?.trim() || null,
          role: role.trim(),
          department: department.trim(),
          joiningDate: new Date(joiningDate),
          employmentType: employmentType.trim(),
          monthlySalary: salaryValue,
          isActive: Boolean(isActive),
        },
      });

      res.status(201).json({
        status: "success",
        message: "Company employee created successfully",
        data: {
          employee: {
            id: employee.id,
            employeeId: employee.employeeId,
            fullName: employee.fullName,
            email: employee.email,
            role: employee.role,
            department: employee.department,
          },
        },
      });
    } catch (error) {
      if (error.code === "P2002") {
        const target = error.meta?.target;
        if (target?.includes("employeeId")) {
          return res.status(409).json({
            status: "error",
            message: "Employee ID already exists",
          });
        }
        if (target?.includes("email")) {
          return res.status(409).json({
            status: "error",
            message: "Email already exists",
          });
        }
        return res.status(409).json({
          status: "error",
          message: "Employee ID or email already exists",
        });
      }

      next(error);
    }
  }
);

/**
 * PATCH /platform/company-employees/:id
 * Update company employee details
 * SUPER_ADMIN only
 */
router.patch(
  "/company-employees/:id",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const {
        fullName,
        email,
        phone,
        role,
        department,
        joiningDate,
        employmentType,
        monthlySalary,
        isActive,
      } = req.body ?? {};

      // Check if employee exists
      const existing = await prisma.companyEmployee.findUnique({
        where: { id },
      });

      if (!existing) {
        return res.status(404).json({
          status: "error",
          message: "Employee not found",
        });
      }

      const data = {};

      if (fullName !== undefined) {
        if (!fullName?.trim()) {
          return res.status(400).json({
            status: "error",
            message: "Full name cannot be empty",
          });
        }
        data.fullName = fullName.trim();
      }

      if (email !== undefined) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          return res.status(400).json({
            status: "error",
            message: "Invalid email format",
          });
        }
        data.email = email.trim().toLowerCase();
      }

      if (phone !== undefined) {
        data.phone = phone?.trim() || null;
      }

      if (role !== undefined) {
        if (!role?.trim()) {
          return res.status(400).json({
            status: "error",
            message: "Role cannot be empty",
          });
        }
        data.role = role.trim();
      }

      if (department !== undefined) {
        if (!department?.trim()) {
          return res.status(400).json({
            status: "error",
            message: "Department cannot be empty",
          });
        }
        data.department = department.trim();
      }

      if (joiningDate !== undefined) {
        data.joiningDate = new Date(joiningDate);
      }

      if (employmentType !== undefined) {
        const validTypes = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"];
        if (!validTypes.includes(employmentType.trim())) {
          return res.status(400).json({
            status: "error",
            message: `Employment type must be one of: ${validTypes.join(", ")}`,
          });
        }
        data.employmentType = employmentType.trim();
      }

      if (monthlySalary !== undefined) {
        const salaryValue = parseFloat(monthlySalary);
        if (isNaN(salaryValue) || salaryValue < 0) {
          return res.status(400).json({
            status: "error",
            message: "Monthly salary must be a positive number",
          });
        }
        data.monthlySalary = salaryValue;
      }

      if (isActive !== undefined) {
        data.isActive = Boolean(isActive);
      }

      if (Object.keys(data).length === 0) {
        return res.status(400).json({
          status: "error",
          message: "No valid fields to update",
        });
      }

      const updated = await prisma.companyEmployee.update({
        where: { id },
        data,
      });

      res.json({
        status: "success",
        message: "Employee updated successfully",
        data: {
          employee: {
            id: updated.id,
            employeeId: updated.employeeId,
            fullName: updated.fullName,
            email: updated.email,
            phone: updated.phone,
            role: updated.role,
            department: updated.department,
            joiningDate: updated.joiningDate,
            employmentType: updated.employmentType,
            monthlySalary: Number(updated.monthlySalary),
            isActive: updated.isActive,
          },
        },
      });
    } catch (error) {
      if (error.code === "P2002") {
        const target = error.meta?.target;
        if (target?.includes("email")) {
          return res.status(409).json({
            status: "error",
            message: "Email already exists",
          });
        }
        return res.status(409).json({
          status: "error",
          message: "Duplicate value conflict",
        });
      }

      next(error);
    }
  }
);

/**
 * DELETE /platform/company-employees/:id
 * Delete company employee
 * SUPER_ADMIN only
 */
router.delete(
  "/company-employees/:id",
  allowRoles("SUPER_ADMIN"),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      // Check if employee exists
      const existing = await prisma.companyEmployee.findUnique({
        where: { id },
      });

      if (!existing) {
        return res.status(404).json({
          status: "error",
          message: "Employee not found",
        });
      }

      await prisma.companyEmployee.delete({
        where: { id },
      });

      res.json({
        status: "success",
        message: "Employee deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  }
);


// ============================================================
// SUPER ADMIN: PLATFORM NOTIFICATIONS
// ============================================================

router.get("/superadmin/notifications", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
    const where = req.query.unreadOnly === "true" ? { isRead: false } : {};
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.platformNotification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
      prisma.platformNotification.count({ where }),
      prisma.platformNotification.count({ where: { isRead: false } }),
    ]);
    res.json({ data: { notifications, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, unreadCount } });
  } catch (error) { next(error); }
});

router.post("/superadmin/notifications", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const title = String(req.body?.title || "").trim();
    const message = String(req.body?.message || "").trim();
    const type = String(req.body?.type || "INFO").toUpperCase();
    if (!title || title.length > 140) return res.status(400).json({ message: "Title is required and must be at most 140 characters." });
    if (!message || message.length > 4000) return res.status(400).json({ message: "Message is required and must be at most 4000 characters." });
    if (!["INFO", "SUCCESS", "WARNING", "ERROR"].includes(type)) return res.status(400).json({ message: "Invalid notification type." });
    
    const notification = await prisma.platformNotification.create({ data: { title, message, type, createdBy: req.user.id } });

    // Audit log - Notification creation
    await auditLog.logNotificationCreate(req, notification);

    res.status(201).json({ data: notification });
  } catch (error) { next(error); }
});

router.patch("/superadmin/notifications/:id/read", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    if (typeof req.body?.isRead !== "boolean") return res.status(400).json({ message: "isRead must be a boolean." });
    const notification = await prisma.platformNotification.update({
      where: { id: req.params.id },
      data: { isRead: req.body.isRead },
    });
    res.json({ data: notification });
  } catch (error) { next(error); }
});

router.delete("/superadmin/notifications/:id", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    // Fetch notification before deletion for audit log
    const notification = await prisma.platformNotification.findUnique({ 
      where: { id: req.params.id },
      select: { id: true, title: true, type: true, message: true },
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found." });
    }

    await prisma.platformNotification.delete({ where: { id: req.params.id } });

    // Audit log - Notification deletion
    await auditLog.logNotificationDelete(req, notification);

    res.json({ message: "Notification deleted." });
  } catch (error) { next(error); }
});

// ============================================================
// SUPER ADMIN: PLATFORM SETTINGS
// ============================================================

const DEFAULT_PLATFORM_SETTINGS = [
  { key: "platformName", value: "SchoolERP", category: "GENERAL", description: "Name displayed across the platform." },
  { key: "allowNewSchools", value: true, category: "OPERATIONS", description: "Controls whether new school tenants can be created." },
];

router.get("/superadmin/settings", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    await Promise.all(DEFAULT_PLATFORM_SETTINGS.map((setting) => prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    })));
    const settings = await prisma.platformSetting.findMany({ orderBy: [{ category: "asc" }, { key: "asc" }] });
    res.json({ data: { settings } });
  } catch (error) { next(error); }
});

router.put("/superadmin/settings/:key", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const key = String(req.params.key || "");
    const value = req.body?.value;
    const definition = DEFAULT_PLATFORM_SETTINGS.find((item) => item.key === key);
    if (!definition) return res.status(404).json({ message: "Unknown platform setting." });
    if (typeof value !== typeof definition.value) return res.status(400).json({ message: `Invalid value type for ${key}.` });
    if (key === "platformName" && (!value.trim() || value.length > 100)) return res.status(400).json({ message: "Platform name must contain 1–100 characters." });
    
    // Get existing value for audit log
    const existingSetting = await prisma.platformSetting.findUnique({ where: { key } });
    
    const setting = await prisma.platformSetting.upsert({
      where: { key },
      update: { value, updatedBy: req.user.id },
      create: { ...definition, value, updatedBy: req.user.id },
    });

    // Audit log - Platform setting update
    await auditLog.logSettingUpdate(req, key, existingSetting?.value, value);

    res.json({ data: setting });
  } catch (error) { next(error); }
});

// ============================================================
// SUPER ADMIN: CENTRAL ISSUE TRACKING
// ============================================================

router.get("/superadmin/issues", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const where = {};
    if (["OPEN", "IN_PROGRESS", "RESOLVED", "IGNORED"].includes(req.query.status)) where.status = req.query.status;
    if (["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(req.query.severity)) where.severity = req.query.severity;
    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 120);
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { message: { contains: search, mode: "insensitive" } },
        { module: { contains: search, mode: "insensitive" } },
        { errorCode: { contains: search, mode: "insensitive" } },
        { requestPath: { contains: search, mode: "insensitive" } },
        { school: { is: { name: { contains: search, mode: "insensitive" } } } },
      ];
    }
    const [issues, total, counts] = await Promise.all([
      prisma.platformIssue.findMany({ where, include: { school: { select: { id: true, name: true, code: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
      prisma.platformIssue.count({ where }),
      prisma.platformIssue.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    res.json({ data: { issues, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, counts: Object.fromEntries(counts.map((item) => [item.status, item._count._all])) } });
  } catch (error) { next(error); }
});

router.patch("/superadmin/issues/:id", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const { status, severity, resolution } = req.body || {};
    
    // Fetch existing issue for audit log
    const existingIssue = await prisma.platformIssue.findUnique({
      where: { id: req.params.id },
      select: { id: true, title: true, status: true, severity: true, resolution: true },
    });

    if (!existingIssue) {
      return res.status(404).json({ message: "Issue not found." });
    }

    const data = {};
    if (status !== undefined) {
      if (!["OPEN", "IN_PROGRESS", "RESOLVED", "IGNORED"].includes(status)) return res.status(400).json({ message: "Invalid issue status." });
      data.status = status;
      data.resolvedAt = status === "RESOLVED" ? new Date() : null;
      data.resolvedBy = status === "RESOLVED" ? req.user.id : null;
    }
    if (severity !== undefined) {
      if (!["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(severity)) return res.status(400).json({ message: "Invalid issue severity." });
      data.severity = severity;
    }
    if (resolution !== undefined) {
      if (typeof resolution !== "string" || resolution.length > 4000) return res.status(400).json({ message: "Resolution must be a string of at most 4000 characters." });
      data.resolution = resolution.trim();
    }
    if (!Object.keys(data).length) return res.status(400).json({ message: "No valid issue updates supplied." });
    
    const issue = await prisma.platformIssue.update({ 
      where: { id: req.params.id }, 
      data, 
      include: { school: { select: { id: true, name: true, code: true } } } 
    });

    // Audit log - Issue update
    await auditLog.logIssueUpdate(req, existingIssue, issue);

    res.json({ data: issue });
  } catch (error) { next(error); }
});


// ============================================================
// SUPER ADMIN: SYSTEM HEALTH (AUTHENTICATED OPERATIONAL METRICS)
// ============================================================
router.get("/superadmin/system-health", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  const startedAt = performance.now();
  try {
    let database = { status: "ok", responseTimeMs: null };
    try {
      const dbStartedAt = performance.now();
      await prisma.$queryRaw`SELECT 1`;
      database.responseTimeMs = Math.round((performance.now() - dbStartedAt) * 100) / 100;
    } catch (dbError) {
      database = { status: "error", responseTimeMs: Math.round((performance.now() - startedAt) * 100) / 100 };
    }

    const memory = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const p95EventLoopDelay = eventLoopMonitor.percentile(95) / 1e6;
    eventLoopMonitor.reset();
    let issueCounts = { open: null, lastHour: null, last24Hours: null };
    if (database.status === "ok") {
      const sinceHour = new Date(Date.now() - 60 * 60 * 1000);
      const sinceDay = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [open, lastHour, last24Hours] = await Promise.all([
        prisma.platformIssue.count({ where: { status: "OPEN" } }),
        prisma.platformIssue.count({ where: { createdAt: { gte: sinceHour } } }),
        prisma.platformIssue.count({ where: { createdAt: { gte: sinceDay } } }),
      ]);
      issueCounts = { open, lastHour, last24Hours };
    }

    res.status(200).json({
      data: {
        overallStatus: database.status === "ok" ? "healthy" : "degraded",
        api: { status: "ok", uptimeSeconds: Math.floor(process.uptime()), responseTimeMs: Math.round((performance.now() - startedAt) * 100) / 100, nodeVersion: process.version, environment: process.env.NODE_ENV || "development" },
        database,
        process: {
          memoryRssBytes: memory.rss,
          heapUsedBytes: memory.heapUsed,
          heapTotalBytes: memory.heapTotal,
          eventLoopP95DelayMs: Number.isFinite(p95EventLoopDelay) ? Math.round(p95EventLoopDelay * 100) / 100 : null,
          cpuUserTimeMs: Math.round(cpuUsage.user / 1000),
          cpuSystemTimeMs: Math.round(cpuUsage.system / 1000),
        },
        issues: issueCounts,
        host: {
          cpuCores: os.cpus().length,
          loadAverage: os.loadavg(),
          totalMemoryBytes: totalMemory,
          freeMemoryBytes: freeMemory,
          memoryUsedPercent: totalMemory ? Math.round(((totalMemory - freeMemory) / totalMemory) * 1000) / 10 : null,
        },
        checkedAt: new Date().toISOString(),
      },
    });
  } catch (error) { next(error); }
});

// ============================================================
// SUPER ADMIN: PLATFORM ANALYTICS (DATE-RANGE AGGREGATES)
// ============================================================
router.get("/superadmin/analytics", allowRoles("SUPER_ADMIN"), async (req, res, next) => {
  try {
    const now = new Date();
    const defaultFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    const parseDate = (value, fallback, label) => {
      if (!value) return fallback;
      const date = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const error = new Error(`${label} must use YYYY-MM-DD format.`);
        error.statusCode = 400;
        throw error;
      }
      return date;
    };
    const fromDate = parseDate(req.query.from, defaultFrom, "from");
    const toDate = parseDate(req.query.to, defaultTo, "to");
    const toExclusive = new Date(toDate);
    toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
    if (fromDate > toDate) {
      const error = new Error("The start date must be on or before the end date.");
      error.statusCode = 400;
      throw error;
    }
    if ((toExclusive - fromDate) / 86400000 > 731) {
      const error = new Error("Analytics date range cannot exceed 24 months.");
      error.statusCode = 400;
      throw error;
    }

    const [totalSchools, totalUsers, totalStudents, roleGroups, schoolRows, studentRows, feeRows, feeTotals] = await Promise.all([
      prisma.school.count(),
      prisma.user.count(),
      prisma.student.count(),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.$queryRaw`SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month, COUNT(*)::int AS count FROM schools WHERE "createdAt" >= ${fromDate} AND "createdAt" < ${toExclusive} GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw`SELECT TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month, COUNT(*)::int AS count FROM students WHERE "createdAt" >= ${fromDate} AND "createdAt" < ${toExclusive} GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw`SELECT TO_CHAR(DATE_TRUNC('month', COALESCE("paymentDate", "createdAt")), 'YYYY-MM') AS month, SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END)::numeric AS collected, SUM(CASE WHEN status IN ('PENDING', 'PARTIAL', 'OVERDUE') THEN amount ELSE 0 END)::numeric AS outstanding FROM fee_payments WHERE COALESCE("paymentDate", "createdAt") >= ${fromDate} AND COALESCE("paymentDate", "createdAt") < ${toExclusive} GROUP BY 1 ORDER BY 1`,
      prisma.feePayment.aggregate({
        where: { OR: [{ paymentDate: { gte: fromDate, lt: toExclusive } }, { paymentDate: null, createdAt: { gte: fromDate, lt: toExclusive } }] },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    const schoolMap = new Map(schoolRows.map((row) => [row.month, Number(row.count)]));
    const studentMap = new Map(studentRows.map((row) => [row.month, Number(row.count)]));
    const feeMap = new Map(feeRows.map((row) => [row.month, { collected: Number(row.collected || 0), outstanding: Number(row.outstanding || 0) }]));
    const monthly = [];
    const cursor = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), 1));
    const lastMonth = new Date(Date.UTC(toDate.getUTCFullYear(), toDate.getUTCMonth(), 1));
    while (cursor <= lastMonth) {
      const month = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`;
      const fees = feeMap.get(month) || { collected: 0, outstanding: 0 };
      monthly.push({ month, schoolsCreated: schoolMap.get(month) || 0, studentsAdmitted: studentMap.get(month) || 0, feesCollected: fees.collected, feesOutstanding: fees.outstanding });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }

    const roles = Object.fromEntries(roleGroups.map((item) => [item.role, item._count._all]));
    res.json({
      data: {
        range: { from: fromDate.toISOString().slice(0, 10), to: toDate.toISOString().slice(0, 10) },
        totals: { schools: totalSchools, users: totalUsers, students: totalStudents, feeTransactions: feeTotals._count._all, feeAmountInRange: Number(feeTotals._sum.amount || 0) },
        roles,
        monthly,
      },
    });
  } catch (error) { next(error); }
});


export default router;