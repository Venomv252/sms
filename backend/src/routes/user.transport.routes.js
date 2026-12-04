import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";
import { markNotificationAsRead, getStudentNotifications } from "../services/notificationService.js";

const router = Router();

// ═══════════════════════════════════════════════════════════════════════════
// PARENT TRANSPORT APIs
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/parent/children
 * Get all children linked to this parent with transport info
 */
router.get("/parent/children", auth, allowRoles("PARENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;

    const children = await prisma.student.findMany({
      where: {
        parentLinks: {
          some: { parentUserId: userId }
        }
      },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true }
        },
        routeAssignments: {
          where: { isActive: true },
          include: {
            route: {
              select: {
                id: true,
                routeNumber: true,
                routeName: true,
                isActive: true
              }
            },
            pickupPoint: {
              select: {
                id: true,
                name: true,
                address: true,
                latitude: true,
                longitude: true,
                estimatedTime: true
              }
            }
          }
        }
      }
    });

    return res.json({
      status: "success",
      data: {
        children: children.map(child => ({
          id: child.id,
          name: `${child.user.firstName} ${child.user.lastName}`,
          rollNumber: child.rollNumber,
          grade: child.grade,
          section: child.section,
          hasTransport: child.routeAssignments.length > 0,
          transportAssignment: child.routeAssignments[0] || null
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/parent/transport/:studentId
 * Get detailed transport information for a specific child
 */
router.get("/parent/transport/:studentId", auth, allowRoles("PARENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { studentId } = req.params;

    // Verify parent-student relationship
    const student = await prisma.student.findFirst({
      where: {
        id: studentId,
        parentLinks: {
          some: { parentUserId: userId }
        }
      },
      include: {
        user: {
          select: { firstName: true, lastName: true }
        },
        routeAssignments: {
          where: { isActive: true },
          include: {
            route: {
              include: {
                pickupPoints: {
                  orderBy: { sequence: 'asc' }
                },
                driver: {
                  select: {
                    phoneNumber: true,
                    user: {
                      select: { firstName: true, lastName: true }
                    }
                  }
                }
              }
            },
            pickupPoint: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student not found or not linked to your account"
      });
    }

    if (student.routeAssignments.length === 0) {
      return res.json({
        status: "success",
        data: {
          student: {
            id: student.id,
            name: `${student.user.firstName} ${student.user.lastName}`
          },
          hasTransport: false,
          message: "No transport assignment for this student"
        }
      });
    }

    const assignment = student.routeAssignments[0];

    // Get active trip for this route
    const activeTrip = await prisma.trip.findFirst({
      where: {
        routeId: assignment.routeId,
        status: "IN_PROGRESS"
      },
      select: {
        id: true,
        startTime: true,
        currentLatitude: true,
        currentLongitude: true,
        lastLocationUpdate: true
      }
    });

    return res.json({
      status: "success",
      data: {
        student: {
          id: student.id,
          name: `${student.user.firstName} ${student.user.lastName}`,
          rollNumber: student.rollNumber,
          grade: student.grade,
          section: student.section
        },
        hasTransport: true,
        route: {
          id: assignment.route.id,
          routeNumber: assignment.route.routeNumber,
          routeName: assignment.route.routeName,
          isActive: assignment.route.isActive,
          pickupPoints: assignment.route.pickupPoints.map(pp => ({
            id: pp.id,
            name: pp.name,
            address: pp.address,
            latitude: pp.latitude,
            longitude: pp.longitude,
            sequence: pp.sequence,
            estimatedTime: pp.estimatedTime,
            isMyPickup: pp.id === assignment.pickupPointId
          }))
        },
        assignedPickupPoint: assignment.pickupPoint,
        driver: assignment.route.driver ? {
          name: `${assignment.route.driver.user.firstName} ${assignment.route.driver.user.lastName}`,
          phoneNumber: assignment.route.driver.phoneNumber
        } : null,
        activeTrip
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/parent/transport/:studentId/notifications
 * Get transport notifications for a child
 */
router.get("/parent/transport/:studentId/notifications", auth, allowRoles("PARENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { studentId } = req.params;
    const { limit, unreadOnly } = req.query;

    const notifications = await getStudentNotifications(studentId, userId, {
      limit: limit ? parseInt(limit) : 50,
      unreadOnly: unreadOnly === 'true'
    });

    return res.json({
      status: "success",
      data: { notifications }
    });
  } catch (error) {
    if (error.message.includes('Unauthorized') || error.message.includes('not found')) {
      return res.status(403).json({
        status: "error",
        message: error.message
      });
    }
    next(error);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// STUDENT TRANSPORT APIs
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/student/transport
 * Get own transport assignment
 */
router.get("/student/transport", auth, allowRoles("STUDENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;

    const student = await prisma.student.findFirst({
      where: { userId },
      include: {
        user: {
          select: { firstName: true, lastName: true }
        },
        routeAssignments: {
          where: { isActive: true },
          include: {
            route: {
              include: {
                pickupPoints: {
                  orderBy: { sequence: 'asc' }
                },
                driver: {
                  select: {
                    phoneNumber: true,
                    user: {
                      select: { firstName: true, lastName: true }
                    }
                  }
                }
              }
            },
            pickupPoint: true
          }
        }
      }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student profile not found"
      });
    }

    if (student.routeAssignments.length === 0) {
      return res.json({
        status: "success",
        data: {
          hasTransport: false,
          message: "No transport assignment"
        }
      });
    }

    const assignment = student.routeAssignments[0];

    // Get active trip for this route
    const activeTrip = await prisma.trip.findFirst({
      where: {
        routeId: assignment.routeId,
        status: "IN_PROGRESS"
      },
      select: {
        id: true,
        startTime: true,
        currentLatitude: true,
        currentLongitude: true,
        lastLocationUpdate: true
      }
    });

    return res.json({
      status: "success",
      data: {
        hasTransport: true,
        route: {
          id: assignment.route.id,
          routeNumber: assignment.route.routeNumber,
          routeName: assignment.route.routeName,
          isActive: assignment.route.isActive,
          pickupPoints: assignment.route.pickupPoints.map(pp => ({
            id: pp.id,
            name: pp.name,
            address: pp.address,
            latitude: pp.latitude,
            longitude: pp.longitude,
            sequence: pp.sequence,
            estimatedTime: pp.estimatedTime,
            isMyPickup: pp.id === assignment.pickupPointId
          }))
        },
        assignedPickupPoint: assignment.pickupPoint,
        driver: assignment.route.driver ? {
          name: `${assignment.route.driver.user.firstName} ${assignment.route.driver.user.lastName}`,
          phoneNumber: assignment.route.driver.phoneNumber
        } : null,
        activeTrip
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/student/transport/notifications
 * Get own transport notifications
 */
router.get("/student/transport/notifications", auth, allowRoles("STUDENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit, unreadOnly } = req.query;

    const student = await prisma.student.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!student) {
      return res.status(404).json({
        status: "error",
        message: "Student profile not found"
      });
    }

    const notifications = await getStudentNotifications(student.id, userId, {
      limit: limit ? parseInt(limit) : 50,
      unreadOnly: unreadOnly === 'true'
    });

    return res.json({
      status: "success",
      data: { notifications }
    });
  } catch (error) {
    next(error);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// TEACHER TRANSPORT APIs
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/teacher/transport/routes
 * Get all school routes (read-only)
 */
router.get("/teacher/transport/routes", auth, allowRoles("TEACHER"), async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    if (!schoolId) {
      return res.status(403).json({
        status: "error",
        message: "No school assignment"
      });
    }

    const routes = await prisma.busRoute.findMany({
      where: {
        schoolId,
        status: 'APPROVED',
        isActive: true
      },
      include: {
        driver: {
          select: {
            phoneNumber: true,
            user: {
              select: { firstName: true, lastName: true }
            }
          }
        },
        pickupPoints: {
          orderBy: { sequence: 'asc' },
          select: {
            id: true,
            name: true,
            address: true,
            sequence: true,
            estimatedTime: true
          }
        },
        _count: {
          select: {
            students: { where: { isActive: true } }
          }
        }
      },
      orderBy: { routeName: 'asc' }
    });

    return res.json({
      status: "success",
      data: {
        routes: routes.map(route => ({
          id: route.id,
          routeNumber: route.routeNumber,
          routeName: route.routeName,
          driverName: route.driver ? `${route.driver.user.firstName} ${route.driver.user.lastName}` : 'Unassigned',
          driverPhone: route.driver?.phoneNumber,
          studentCount: route._count.students,
          pickupPoints: route.pickupPoints
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/teacher/transport/active-trips
 * Get all active trips for the school
 */
router.get("/teacher/transport/active-trips", auth, allowRoles("TEACHER"), async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;

    if (!schoolId) {
      return res.status(403).json({
        status: "error",
        message: "No school assignment"
      });
    }

    const activeTrips = await prisma.trip.findMany({
      where: {
        bus: { schoolId },
        status: "IN_PROGRESS"
      },
      include: {
        bus: {
          select: {
            busNumber: true,
            registrationNumber: true
          }
        },
        route: {
          select: {
            routeName: true,
            routeNumber: true
          }
        }
      },
      orderBy: { startTime: 'desc' }
    });

    return res.json({
      status: "success",
      data: {
        trips: activeTrips.map(trip => ({
          id: trip.id,
          busNumber: trip.bus.busNumber,
          routeName: trip.route?.routeName || trip.routeName,
          routeNumber: trip.route?.routeNumber,
          startTime: trip.startTime,
          currentLatitude: trip.currentLatitude,
          currentLongitude: trip.currentLongitude,
          lastLocationUpdate: trip.lastLocationUpdate
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// SHARED: MARK NOTIFICATION AS READ
// ═══════════════════════════════════════════════════════════════════════════

/**
 * PATCH /api/notifications/:id/read
 * Mark notification as read (parent or student)
 */
router.patch("/notifications/:id/read", auth, allowRoles("PARENT", "STUDENT"), async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const notification = await markNotificationAsRead(id, userId);

    return res.json({
      status: "success",
      message: "Notification marked as read",
      data: { notification }
    });
  } catch (error) {
    if (error.message.includes('Unauthorized') || error.message.includes('not found')) {
      return res.status(403).json({
        status: "error",
        message: error.message
      });
    }
    next(error);
  }
});

export default router;
