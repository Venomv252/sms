import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth, allowRoles } from "../middleware/auth.js";
import { haversineDistance } from "../utils/haversine.js";

const router = Router();

// All routes require authentication and DRIVER role
router.use(auth, allowRoles("DRIVER"));

// Minimum distance between pickup points to prevent duplicates
const MIN_DISTANCE_METERS = 50;

// ═══════════════════════════════════════════════════════════════════════════
// ROUTE CREATION WORKFLOW
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/driver/routes
 * Create a new draft route
 */
router.post("/routes", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const schoolId = req.user.schoolId;
    const { routeName, busId, startPoint, endPoint, description } = req.body;

    if (!routeName?.trim()) {
      return res.status(400).json({
        status: "error",
        message: "Route name is required"
      });
    }

    if (!busId) {
      return res.status(400).json({
        status: "error",
        message: "Bus ID is required"
      });
    }

    // Verify driver profile exists
    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true, employeeId: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify bus belongs to same school
    const bus = await prisma.bus.findFirst({
      where: { id: busId, schoolId },
      select: { id: true, busNumber: true, isActive: true }
    });

    if (!bus) {
      return res.status(404).json({
        status: "error",
        message: "Bus not found or does not belong to your school"
      });
    }

    if (!bus.isActive) {
      return res.status(400).json({
        status: "error",
        message: "Cannot create route for inactive bus"
      });
    }

    // Generate unique route number
    const routeCount = await prisma.busRoute.count({
      where: { schoolId }
    });
    const routeNumber = `RT-${schoolId.substring(0, 8)}-${String(routeCount + 1).padStart(4, '0')}`;

    // Create draft route
    const route = await prisma.busRoute.create({
      data: {
        routeNumber,
        routeName: routeName.trim(),
        busId,
        driverId: driver.id,
        schoolId,
        startPoint: startPoint?.trim() || "To be recorded",
        endPoint: endPoint?.trim() || "To be recorded",
        status: "DRAFT",
        createdBy: driver.id,
        isActive: false, // Not active until approved
        isPublished: false
      },
      include: {
        driver: {
          include: {
            user: {
              select: { firstName: true, lastName: true }
            }
          }
        }
      }
    });

    return res.status(201).json({
      status: "success",
      message: "Route created successfully",
      data: {
        route: {
          id: route.id,
          routeNumber: route.routeNumber,
          routeName: route.routeName,
          busId: route.busId,
          status: route.status,
          createdBy: `${route.driver.user.firstName} ${route.driver.user.lastName}`,
          createdAt: route.createdAt
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/driver/routes
 * Get all routes created by this driver
 */
router.get("/routes", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.json({
        status: "success",
        data: { routes: [] }
      });
    }

    const where = {
      createdBy: driver.id,
      ...(status && { status })
    };

    const routes = await prisma.busRoute.findMany({
      where,
      include: {
        pickupPoints: {
          orderBy: { sequence: 'asc' }
        },
        submission: {
          select: {
            status: true,
            submittedAt: true,
            reviewedAt: true,
            rejectionReason: true,
            approvalNotes: true
          }
        },
        _count: {
          select: {
            pickupPoints: true,
            students: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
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
          isPublished: route.isPublished,
          pickupPointCount: route._count.pickupPoints,
          studentCount: route._count.students,
          startPoint: route.startPoint,
          endPoint: route.endPoint,
          distance: route.distance,
          duration: route.duration,
          createdAt: route.createdAt,
          submission: route.submission,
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
 * GET /api/driver/routes/:id
 * Get single route details
 */
router.get("/routes/:id", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    const route = await prisma.busRoute.findFirst({
      where: {
        id,
        createdBy: driver.id
      },
      include: {
        pickupPoints: {
          orderBy: { sequence: 'asc' }
        },
        submission: true,
        students: {
          where: { isActive: true },
          include: {
            student: {
              include: {
                user: {
                  select: { firstName: true, lastName: true }
                }
              }
            }
          }
        }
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
 * POST /api/driver/routes/:id/locations
 * Add a pickup point to the route
 */
router.post("/routes/:id/locations", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { name, address, latitude, longitude, estimatedTime } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        status: "error",
        message: "Latitude and longitude are required"
      });
    }

    // Validate GPS coordinates
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        status: "error",
        message: "Invalid GPS coordinates"
      });
    }

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify route ownership and status
    const route = await prisma.busRoute.findFirst({
      where: {
        id,
        createdBy: driver.id
      },
      include: {
        pickupPoints: {
          orderBy: { sequence: 'asc' }
        }
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    // Can only add pickup points to DRAFT or REJECTED routes
    if (route.status !== 'DRAFT' && route.status !== 'REJECTED') {
      return res.status(400).json({
        status: "error",
        message: "Cannot add pickup points to a route that is not in DRAFT or REJECTED status"
      });
    }

    // Check for duplicate proximity (prevent accidental duplicate taps)
    for (const existingPoint of route.pickupPoints) {
      if (existingPoint.latitude && existingPoint.longitude) {
        const distance = haversineDistance(
          latitude,
          longitude,
          existingPoint.latitude,
          existingPoint.longitude
        );

        if (distance < MIN_DISTANCE_METERS) {
          return res.status(400).json({
            status: "error",
            message: `Too close to existing pickup point "${existingPoint.name}" (${Math.round(distance)} meters). Minimum distance is ${MIN_DISTANCE_METERS} meters.`
          });
        }
      }
    }

    // Calculate next sequence number
    const maxSequence = route.pickupPoints.length > 0
      ? Math.max(...route.pickupPoints.map(p => p.sequence))
      : 0;
    const sequence = maxSequence + 1;

    // Auto-generate name if not provided
    const pickupName = name?.trim() || 
      (sequence === 1 ? "Starting Point" : `Pickup Point ${sequence - 1}`);

    // Create pickup point
    const pickupPoint = await prisma.pickupPoint.create({
      data: {
        routeId: id,
        name: pickupName,
        address: address?.trim() || "Address not provided",
        latitude,
        longitude,
        sequence,
        estimatedTime: estimatedTime?.trim() || null
      }
    });

    return res.status(201).json({
      status: "success",
      message: "Pickup point added successfully",
      data: {
        pickupPoint: {
          id: pickupPoint.id,
          name: pickupPoint.name,
          address: pickupPoint.address,
          latitude: pickupPoint.latitude,
          longitude: pickupPoint.longitude,
          sequence: pickupPoint.sequence,
          estimatedTime: pickupPoint.estimatedTime
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/driver/routes/:routeId/locations/:locationId
 * Update a pickup point (rename, update estimated time)
 */
router.patch("/routes/:routeId/locations/:locationId", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { routeId, locationId } = req.params;
    const { name, address, estimatedTime } = req.body;

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify route ownership
    const route = await prisma.busRoute.findFirst({
      where: {
        id: routeId,
        createdBy: driver.id
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    // Can only edit DRAFT or REJECTED routes
    if (route.status !== 'DRAFT' && route.status !== 'REJECTED') {
      return res.status(400).json({
        status: "error",
        message: "Cannot edit pickup points on a route that is not in DRAFT or REJECTED status"
      });
    }

    // Verify pickup point belongs to this route
    const pickupPoint = await prisma.pickupPoint.findFirst({
      where: {
        id: locationId,
        routeId
      }
    });

    if (!pickupPoint) {
      return res.status(404).json({
        status: "error",
        message: "Pickup point not found"
      });
    }

    // Update pickup point
    const updated = await prisma.pickupPoint.update({
      where: { id: locationId },
      data: {
        ...(name && { name: name.trim() }),
        ...(address && { address: address.trim() }),
        ...(estimatedTime !== undefined && { estimatedTime: estimatedTime?.trim() || null })
      }
    });

    return res.json({
      status: "success",
      message: "Pickup point updated successfully",
      data: { pickupPoint: updated }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/driver/routes/:routeId/locations/:locationId
 * Delete a pickup point
 */
router.delete("/routes/:routeId/locations/:locationId", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { routeId, locationId } = req.params;

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify route ownership
    const route = await prisma.busRoute.findFirst({
      where: {
        id: routeId,
        createdBy: driver.id
      },
      include: {
        pickupPoints: {
          orderBy: { sequence: 'asc' }
        }
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    // Can only delete from DRAFT or REJECTED routes
    if (route.status !== 'DRAFT' && route.status !== 'REJECTED') {
      return res.status(400).json({
        status: "error",
        message: "Cannot delete pickup points from a route that is not in DRAFT or REJECTED status"
      });
    }

    // Verify pickup point exists and belongs to this route
    const pickupPoint = await prisma.pickupPoint.findFirst({
      where: {
        id: locationId,
        routeId
      }
    });

    if (!pickupPoint) {
      return res.status(404).json({
        status: "error",
        message: "Pickup point not found"
      });
    }

    // Check if any students are assigned to this pickup point
    const assignedStudents = await prisma.studentRouteAssignment.count({
      where: {
        pickupPointId: locationId,
        isActive: true
      }
    });

    if (assignedStudents > 0) {
      return res.status(400).json({
        status: "error",
        message: `Cannot delete pickup point with ${assignedStudents} assigned student(s). Please reassign students first.`
      });
    }

    // Delete the pickup point
    await prisma.pickupPoint.delete({
      where: { id: locationId }
    });

    // Resequence remaining pickup points
    const remainingPoints = route.pickupPoints.filter(p => p.id !== locationId);
    for (let i = 0; i < remainingPoints.length; i++) {
      await prisma.pickupPoint.update({
        where: { id: remainingPoints[i].id },
        data: { sequence: i + 1 }
      });
    }

    return res.json({
      status: "success",
      message: "Pickup point deleted successfully"
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/driver/routes/:id/reorder
 * Reorder pickup points by sequence
 */
router.patch("/routes/:id/reorder", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { pickupPointIds } = req.body; // Array of pickup point IDs in new order

    if (!Array.isArray(pickupPointIds) || pickupPointIds.length === 0) {
      return res.status(400).json({
        status: "error",
        message: "pickupPointIds must be a non-empty array"
      });
    }

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify route ownership
    const route = await prisma.busRoute.findFirst({
      where: {
        id,
        createdBy: driver.id
      },
      include: {
        pickupPoints: true
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    // Can only reorder DRAFT or REJECTED routes
    if (route.status !== 'DRAFT' && route.status !== 'REJECTED') {
      return res.status(400).json({
        status: "error",
        message: "Cannot reorder pickup points on a route that is not in DRAFT or REJECTED status"
      });
    }

    // Verify all pickup point IDs belong to this route
    const routePickupIds = new Set(route.pickupPoints.map(p => p.id));
    for (const ppId of pickupPointIds) {
      if (!routePickupIds.has(ppId)) {
        return res.status(400).json({
          status: "error",
          message: `Pickup point ${ppId} does not belong to this route`
        });
      }
    }

    // Check if all pickup points are included
    if (pickupPointIds.length !== route.pickupPoints.length) {
      return res.status(400).json({
        status: "error",
        message: "Must include all pickup points in reorder"
      });
    }

    // Update sequence for each pickup point
    const updates = pickupPointIds.map((ppId, index) =>
      prisma.pickupPoint.update({
        where: { id: ppId },
        data: { sequence: index + 1 }
      })
    );

    await prisma.$transaction(updates);

    // Fetch updated pickup points
    const updatedPoints = await prisma.pickupPoint.findMany({
      where: { routeId: id },
      orderBy: { sequence: 'asc' }
    });

    return res.json({
      status: "success",
      message: "Pickup points reordered successfully",
      data: { pickupPoints: updatedPoints }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/driver/routes/:id/submit
 * Submit route for principal approval
 */
router.post("/routes/:id/submit", async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const driver = await prisma.driver.findUnique({
      where: { userId },
      select: { id: true }
    });

    if (!driver) {
      return res.status(404).json({
        status: "error",
        message: "Driver profile not found"
      });
    }

    // Verify route ownership
    const route = await prisma.busRoute.findFirst({
      where: {
        id,
        createdBy: driver.id
      },
      include: {
        pickupPoints: true
      }
    });

    if (!route) {
      return res.status(404).json({
        status: "error",
        message: "Route not found"
      });
    }

    // Can only submit DRAFT or REJECTED routes
    if (route.status !== 'DRAFT' && route.status !== 'REJECTED') {
      return res.status(400).json({
        status: "error",
        message: "Only DRAFT or REJECTED routes can be submitted for approval"
      });
    }

    // Validation: Must have at least 2 pickup points
    if (route.pickupPoints.length < 2) {
      return res.status(400).json({
        status: "error",
        message: "Route must have at least 2 pickup points (starting point and at least one pickup)"
      });
    }

    // Validation: All pickup points must have GPS coordinates
    const pointsWithoutGPS = route.pickupPoints.filter(p => !p.latitude || !p.longitude);
    if (pointsWithoutGPS.length > 0) {
      return res.status(400).json({
        status: "error",
        message: `${pointsWithoutGPS.length} pickup point(s) are missing GPS coordinates`
      });
    }

    // Update route status and create/update submission
    await prisma.$transaction([
      prisma.busRoute.update({
        where: { id },
        data: {
          status: 'PENDING_APPROVAL',
          rejectionNotes: null // Clear any previous rejection notes
        }
      }),
      prisma.routeSubmission.upsert({
        where: { routeId: id },
        create: {
          routeId: id,
          submittedBy: driver.id,
          status: 'PENDING_APPROVAL'
        },
        update: {
          status: 'PENDING_APPROVAL',
          submittedAt: new Date(),
          reviewedBy: null,
          reviewedAt: null,
          rejectionReason: null,
          approvalNotes: null
        }
      })
    ]);

    return res.json({
      status: "success",
      message: "Route submitted for approval successfully"
    });
  } catch (error) {
    next(error);
  }
});

export default router;
