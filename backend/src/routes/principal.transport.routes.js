import express from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";
import { requireSchoolScope } from "../middleware/schoolScope.js";

const router = express.Router();

// All routes require PRINCIPAL role and school assignment
router.use(auth, allowRoles("PRINCIPAL"), requireSchoolScope);

// ═══════════════════════════════════════════════════════════════════════════
// ROUTE APPROVAL WORKFLOW
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/principal/transport/routes/pending
 * Get all routes pending approval
 */
router.get("/transport/routes/pending", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    const routes = await prisma.busRoute.findMany({
      where: {
        schoolId,
        status: 'PENDING_APPROVAL'
      },
      include: {
        driver: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true }
            }
          }
        },
        pickupPoints: {
          orderBy: { sequence: 'asc' }
        },
        submission: {
          select: {
            submittedAt: true,
            submittedBy: true
          }
        },
        _count: {
          select: {
            pickupPoints: true
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    return res.json({
      status: "success",
      data: {
        routes: routes.map(route => ({
          id: route.id,
          routeNumber: route.routeNumber,
          routeName: route.routeName,
          busId: route.busId,
          status: route.status,
          submittedAt: route.submission?.submittedAt,
          submittedBy: {
            name: route.driver ? `${route.driver.user.firstName} ${route.driver.user.lastName}` : 'Unknown',
            email: route.driver?.user.email
          },
          pickupPointCount: route._count.pickupPoints,
          startPoint: route.startPoint,
          endPoint: route.endPoint,
          distance: route.distance,
          pickupPoints: route.pickupPoints.map(pp => ({
            id: pp.id,
            name: pp.name,
            address: pp.address,
            latitude: pp.latitude,
            longitude: pp.longitude,
            sequence: pp.sequence,
            estimatedTime: pp.estimatedTime
          }))
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/principal/transport/routes
 * Get all routes for the school with filtering
 */
router.get("/transport/routes", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { status, page = 1, limit = 20 } = req.query;

    const where = {
      schoolId,
      ...(status && { status })
    };

    const [routes, total] = await Promise.all([
      prisma.busRoute.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
        include: {
          driver: {
            include: {
              user: {
                select: { firstName: true, lastName: true }
              }
            }
          },
          pickupPoints: {
            orderBy: { sequence: 'asc' }
          },
          _count: {
            select: {
              pickupPoints: true,
              students: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.busRoute.count({ where })
    ]);

    return res.json({
      status: "success",
      data: {
        routes: routes.map(route => ({
          id: route.id,
          routeNumber: route.routeNumber,
          routeName: route.routeName,
          busId: route.busId,
          status: route.status,
          isActive: route.isActive,
          isPublished: route.isPublished,
          driverName: route.driver ? `${route.driver.user.firstName} ${route.driver.user.lastName}` : 'Unassigned',
          pickupPointCount: route._count.pickupPoints,
          studentCount: route._count.students,
          startPoint: route.startPoint,
          endPoint: route.endPoint,
          distance: route.distance,
          duration: route.duration,
          createdAt: route.createdAt,
          pickupPoints: route.pickupPoints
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
});

/**
 * GET /api/principal/transport/routes/:id
 * Get detailed route information
 */
router.get("/transport/routes/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    const route = await prisma.busRoute.findFirst({
      where: { id, schoolId },
      include: {
        driver: {
          include: {
            user: {
              select: { firstName: true, lastName: true, email: true, phoneNumber: true }
            }
          }
        },
        pickupPoints: {
          orderBy: { sequence: 'asc' },
          include: {
            _count: {
              select: {
                students: { where: { isActive: true } }
              }
            }
          }
        },
        students: {
          where: { isActive: true },
          include: {
            student: {
              include: {
                user: {
                  select: { firstName: true, lastName: true }
                }
              }
            },
            pickupPoint: {
              select: { name: true, address: true }
            }
          }
        },
        submission: true
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    return res.json({
      status: "success",
      data: { route }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/principal/transport/routes/:id/approve
 * Approve a route submission
 */
router.post("/transport/routes/:id/approve", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const { id } = req.params;
    const { notes } = req.body;

    // Verify route exists and belongs to school
    const route = await prisma.busRoute.findFirst({
      where: { id, schoolId },
      include: { submission: true }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    if (route.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        status: "error",
        message: "Route is not pending approval"
      });
    }

    // Update route and submission
    await prisma.$transaction([
      prisma.busRoute.update({
        where: { id },
        data: {
          status: 'APPROVED',
          isActive: true,
          isPublished: true,
          publishedAt: new Date(),
          rejectionNotes: null
        }
      }),
      prisma.routeSubmission.update({
        where: { routeId: id },
        data: {
          status: 'APPROVED',
          reviewedBy: userId,
          reviewedAt: new Date(),
          approvalNotes: notes?.trim() || null,
          rejectionReason: null
        }
      })
    ]);

    return res.json({
      status: "success",
      message: "Route approved successfully"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/principal/transport/routes/:id/reject
 * Reject a route submission
 */
router.post("/transport/routes/:id/reject", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const userId = req.user.id;
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason?.trim()) {
      return res.status(400).json({
        status: "error",
        message: "Rejection reason is required"
      });
    }

    // Verify route exists and belongs to school
    const route = await prisma.busRoute.findFirst({
      where: { id, schoolId },
      include: { submission: true }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    if (route.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        status: "error",
        message: "Route is not pending approval"
      });
    }

    // Update route and submission
    await prisma.$transaction([
      prisma.busRoute.update({
        where: { id },
        data: {
          status: 'REJECTED',
          isActive: false,
          isPublished: false,
          rejectionNotes: reason.trim()
        }
      }),
      prisma.routeSubmission.update({
        where: { routeId: id },
        data: {
          status: 'REJECTED',
          reviewedBy: userId,
          reviewedAt: new Date(),
          rejectionReason: reason.trim(),
          approvalNotes: null
        }
      })
    ]);

    return res.json({
      status: "success",
      message: "Route rejected successfully"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/principal/transport/routes/:id/activate
 * Activate or deactivate an approved route
 */
router.patch("/transport/routes/:id/activate", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        status: "error",
        message: "isActive must be a boolean"
      });
    }

    // Verify route exists and belongs to school
    const route = await prisma.busRoute.findFirst({
      where: { id, schoolId }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    if (route.status !== 'APPROVED') {
      return res.status(400).json({
        status: "error",
        message: "Only approved routes can be activated/deactivated"
      });
    }

    // Update route
    const updated = await prisma.busRoute.update({
      where: { id },
      data: { isActive }
    });

    return res.json({
      status: "success",
      message: `Route ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: { route: updated }
    });
  } catch (error) {
    next(error);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// STUDENT TRANSPORT ASSIGNMENTS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/principal/transport/student-assignments
 * Get all student transport assignments
 */
router.get("/transport/student-assignments", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { routeId, search, page = 1, limit = 50 } = req.query;

    const where = {
      route: { schoolId },
      ...(routeId && { routeId }),
      ...(search && {
        student: {
          OR: [
            { user: { firstName: { contains: search, mode: 'insensitive' } } },
            { user: { lastName: { contains: search, mode: 'insensitive' } } },
            { rollNumber: { contains: search, mode: 'insensitive' } }
          ]
        }
      })
    };

    const [assignments, total] = await Promise.all([
      prisma.studentRouteAssignment.findMany({
        where,
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
        include: {
          student: {
            include: {
              user: {
                select: { firstName: true, lastName: true }
              }
            }
          },
          route: {
            select: { routeNumber: true, routeName: true }
          },
          pickupPoint: {
            select: { name: true, address: true, estimatedTime: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.studentRouteAssignment.count({ where })
    ]);

    return res.json({
      status: "success",
      data: {
        assignments: assignments.map(a => ({
          id: a.id,
          student: {
            id: a.student.id,
            name: `${a.student.user.firstName} ${a.student.user.lastName}`,
            rollNumber: a.student.rollNumber,
            grade: a.student.grade,
            section: a.student.section
          },
          route: {
            id: a.routeId,
            routeNumber: a.route.routeNumber,
            routeName: a.route.routeName
          },
          pickupPoint: {
            id: a.pickupPointId,
            name: a.pickupPoint.name,
            address: a.pickupPoint.address,
            estimatedTime: a.pickupPoint.estimatedTime
          },
          isActive: a.isActive,
          createdAt: a.createdAt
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
});

/**
 * POST /api/principal/transport/student-assignments
 * Assign a student to a route and pickup point
 */
router.post("/transport/student-assignments", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentId, routeId, pickupPointId } = req.body;

    if (!studentId || !routeId || !pickupPointId) {
      return res.status(400).json({
        status: "error",
        message: "studentId, routeId, and pickupPointId are required"
      });
    }

    // Verify student belongs to school
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        user: { schoolId }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found or does not belong to your school"
      });
    }

    // Verify route belongs to school and is approved/active
    const route = await prisma.busRoute.findFirst({
      where: {
        id: routeId,
        schoolId,
        status: 'APPROVED',
        isActive: true
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found, not approved, or not active"
      });
    }

    // Verify pickup point belongs to this route
    const pickupPoint = await prisma.pickupPoint.findFirst({
      where: {
        id: pickupPointId,
        routeId
      }
    });

    if (!pickupPoint) {
      return res.status(404).json({
        status: "error",
        message: "Pickup point not found or does not belong to this route"
      });
    }

    // Check if student already has an assignment
    const existingAssignment = await prisma.studentRouteAssignment.findFirst({
      where: {
        studentId,
        isActive: true
      }
    });

    if (existingAssignment) {
      return res.status(400).json({
        status: "error",
        message: "Student already has an active transport assignment. Please deactivate it first."
      });
    }

    // Create assignment
    const assignment = await prisma.studentRouteAssignment.create({
      data: {
        studentId,
        routeId,
        pickupPointId,
        isActive: true
      },
      include: {
        student: {
          include: {
            user: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        route: {
          select: { routeNumber: true, routeName: true }
        },
        pickupPoint: {
          select: { name: true, address: true }
        }
      }
    });

    return res.status(201).json({
      status: "success",
      message: "Student assigned to route successfully",
      data: { assignment }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/principal/transport/student-assignments/:id
 * Update student transport assignment
 */
router.patch("/transport/student-assignments/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const { routeId, pickupPointId, isActive } = req.body;

    // Verify assignment belongs to school
    const assignment = await prisma.studentRouteAssignment.findFirst({
      where: {
        id,
        route: { schoolId }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        status: "error",
        message: "Assignment not found"
      });
    }

    // Build update data
    const updateData = {};

    if (routeId) {
      // Verify new route
      const route = await prisma.busRoute.findFirst({
        where: { id: routeId, schoolId, status: 'APPROVED', isActive: true }
      });
      if (!route) {
        return res.status(404).json({
          status: "error",
          message: "Route not found or not active"
        });
      }
      updateData.routeId = routeId;
    }

    if (pickupPointId) {
      // Verify pickup point belongs to route
      const targetRouteId = routeId || assignment.routeId;
      const pickupPoint = await prisma.pickupPoint.findFirst({
        where: { id: pickupPointId, routeId: targetRouteId }
      });
      if (!pickupPoint) {
        return res.status(404).json({
          status: "error",
          message: "Pickup point not found or does not belong to route"
        });
      }
      updateData.pickupPointId = pickupPointId;
    }

    if (typeof isActive === 'boolean') {
      updateData.isActive = isActive;
    }

    // Update assignment
    const updated = await prisma.studentRouteAssignment.update({
      where: { id },
      data: updateData,
      include: {
        student: {
          include: {
            user: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        route: {
          select: { routeNumber: true, routeName: true }
        },
        pickupPoint: {
          select: { name: true, address: true }
        }
      }
    });

    return res.json({
      status: "success",
      message: "Assignment updated successfully",
      data: { assignment: updated }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/principal/transport/student-assignments/:id
 * Remove student transport assignment
 */
router.delete("/transport/student-assignments/:id", async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;

    // Verify assignment belongs to school
    const assignment = await prisma.studentRouteAssignment.findFirst({
      where: {
        id,
        route: { schoolId }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        status: "error",
        message: "Assignment not found"
      });
    }

    // Delete assignment
    await prisma.studentRouteAssignment.delete({
      where: { id }
    });

    return res.json({
      status: "success",
      message: "Assignment removed successfully"
    });
  } catch (error) {
    next(error);
  }
});

export default router;
