import prisma from "../config/prisma.js";
import { haversineDistance } from "../utils/haversine.js";
import { sendNotificationToUser } from "./websocket.js";

// Distance thresholds in meters
const THRESHOLD_1KM = 1000;
const THRESHOLD_500M = 500;
const THRESHOLD_ARRIVED = 50;

/**
 * Check proximity of bus to all pickup points and send notifications
 * Called after every GPS location update
 * 
 * @param {string} tripId - The active trip ID
 * @param {number} latitude - Current bus latitude
 * @param {number} longitude - Current bus longitude
 */
export async function checkProximityNotifications(tripId, latitude, longitude) {
  try {
    // 1. Get trip with route information
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        route: {
          include: {
            pickupPoints: {
              orderBy: { sequence: 'asc' }
            }
          }
        }
      }
    });

    if (!trip || !trip.routeId || !trip.route) {
      console.log(`Trip ${tripId} has no associated route. Skipping proximity checks.`);
      return;
    }

    // 2. Get all active student assignments for this route
    const assignments = await prisma.studentRouteAssignment.findMany({
      where: {
        routeId: trip.routeId,
        isActive: true
      },
      include: {
        student: {
          include: {
            user: {
              select: { id: true, firstName: true, lastName: true }
            },
            parentLinks: {
              include: {
                parent: {
                  select: { id: true, firstName: true, lastName: true, email: true }
                }
              }
            }
          }
        },
        pickupPoint: true
      }
    });

    console.log(`Checking proximity for ${assignments.length} students on trip ${tripId}`);

    // 3. For each student assignment, check distance to their pickup point
    for (const assignment of assignments) {
      const pickup = assignment.pickupPoint;
      
      if (!pickup.latitude || !pickup.longitude) {
        console.warn(`Pickup point ${pickup.id} (${pickup.name}) has no GPS coordinates. Skipping.`);
        continue;
      }

      // Calculate distance from bus to pickup point
      const distance = haversineDistance(
        latitude,
        longitude,
        pickup.latitude,
        pickup.longitude
      );

      // 4. Check which notifications have already been sent for this trip
      const sentNotifications = await prisma.transportNotification.findMany({
        where: {
          tripId,
          studentId: assignment.studentId,
          pickupPointId: pickup.id
        },
        select: { notificationType: true }
      });

      const sentTypes = new Set(sentNotifications.map(n => n.notificationType));

      // 5. Determine which notifications to send based on distance thresholds
      const notificationsToSend = [];

      if (distance <= THRESHOLD_ARRIVED && !sentTypes.has('ARRIVED')) {
        notificationsToSend.push({
          type: 'ARRIVED',
          title: '🚌 Bus Has Arrived!',
          message: `Your child's school bus has arrived at ${pickup.name}. Please come to the pickup point.`
        });
      } else if (distance <= THRESHOLD_500M && !sentTypes.has('APPROACHING_500M')) {
        notificationsToSend.push({
          type: 'APPROACHING_500M',
          title: '🚌 Bus Almost Here!',
          message: `Your child's school bus is approximately 500 metres from ${pickup.name}. Please head out now!`
        });
      } else if (distance <= THRESHOLD_1KM && !sentTypes.has('APPROACHING_1KM')) {
        notificationsToSend.push({
          type: 'APPROACHING_1KM',
          title: '🚌 School Bus Approaching!',
          message: `Your child's school bus is approximately 1 km away from ${pickup.name}. Please get ready.`
        });
      }

      // 6. Send and persist each notification
      for (const notif of notificationsToSend) {
        try {
          // Persist to database (with unique constraint for deduplication)
          const notification = await prisma.transportNotification.create({
            data: {
              studentId: assignment.studentId,
              tripId,
              pickupPointId: pickup.id,
              notificationType: notif.type,
              title: notif.title,
              message: notif.message,
              distanceMeters: Math.round(distance),
              deliveredVia: ['WEBSOCKET'] // Will add FCM later if configured
            }
          });

          const studentName = `${assignment.student.user.firstName} ${assignment.student.user.lastName}`;

          // Send to student via WebSocket
          sendNotificationToUser(assignment.student.user.id, {
            type: 'proximity_alert',
            notificationId: notification.id,
            notificationType: notif.type,
            title: notif.title,
            message: notif.message,
            distance: Math.round(distance),
            pickupName: pickup.name,
            tripId
          });

          // Send to all parents via WebSocket
          for (const parentLink of assignment.student.parentLinks) {
            sendNotificationToUser(parentLink.parent.id, {
              type: 'proximity_alert',
              notificationId: notification.id,
              notificationType: notif.type,
              title: notif.title,
              message: notif.message,
              studentName,
              distance: Math.round(distance),
              pickupName: pickup.name,
              tripId
            });
          }

          console.log(`✓ Sent ${notif.type} notification for student ${studentName} at ${pickup.name} (${Math.round(distance)}m away)`);

          // TODO: Queue FCM push notification if Firebase credentials are configured
          // await queueFCMNotification(notification);

        } catch (error) {
          if (error.code === 'P2002') {
            // Unique constraint violation - notification already sent
            console.log(`Notification ${notif.type} already sent for student ${assignment.studentId} at pickup ${pickup.id}`);
          } else {
            console.error(`Error sending notification:`, error);
          }
        }
      }
    }
  } catch (error) {
    console.error(`Error in checkProximityNotifications:`, error);
    // Don't throw - we don't want GPS updates to fail if notification service has issues
  }
}

/**
 * Send trip started notification to all students on the route
 * 
 * @param {string} tripId - The trip ID
 * @param {string} routeId - The route ID
 */
export async function sendTripStartedNotifications(tripId, routeId) {
  try {
    const assignments = await prisma.studentRouteAssignment.findMany({
      where: {
        routeId,
        isActive: true
      },
      include: {
        student: {
          include: {
            user: true,
            parentLinks: {
              include: {
                parent: true
              }
            }
          }
        },
        pickupPoint: true
      }
    });

    const route = await prisma.busRoute.findUnique({
      where: { id: routeId },
      select: { routeName: true }
    });

    for (const assignment of assignments) {
      try {
        const notification = await prisma.transportNotification.create({
          data: {
            studentId: assignment.studentId,
            tripId,
            pickupPointId: assignment.pickupPointId,
            notificationType: 'TRIP_STARTED',
            title: '🚌 Trip Started',
            message: `The school bus for route "${route?.routeName}" has started. Expected pickup at ${assignment.pickupPoint.name}.`,
            deliveredVia: ['WEBSOCKET']
          }
        });

        const studentName = `${assignment.student.user.firstName} ${assignment.student.user.lastName}`;

        // Send to student
        sendNotificationToUser(assignment.student.user.id, {
          type: 'trip_started',
          notificationId: notification.id,
          title: notification.title,
          message: notification.message,
          pickupName: assignment.pickupPoint.name,
          tripId
        });

        // Send to parents
        for (const parentLink of assignment.student.parentLinks) {
          sendNotificationToUser(parentLink.parent.id, {
            type: 'trip_started',
            notificationId: notification.id,
            title: notification.title,
            message: notification.message,
            studentName,
            pickupName: assignment.pickupPoint.name,
            tripId
          });
        }
      } catch (error) {
        if (error.code !== 'P2002') {
          console.error(`Error sending trip started notification:`, error);
        }
      }
    }
  } catch (error) {
    console.error(`Error in sendTripStartedNotifications:`, error);
  }
}

/**
 * Mark notification as read
 * 
 * @param {string} notificationId - The notification ID
 * @param {string} userId - The user ID (for authorization)
 */
export async function markNotificationAsRead(notificationId, userId) {
  // Verify notification belongs to this user (either student or parent)
  const notification = await prisma.transportNotification.findUnique({
    where: { id: notificationId },
    include: {
      student: {
        include: {
          user: true,
          parentLinks: {
            where: { parentUserId: userId }
          }
        }
      }
    }
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  const isStudent = notification.student.user.id === userId;
  const isParent = notification.student.parentLinks.length > 0;

  if (!isStudent && !isParent) {
    throw new Error('Unauthorized to mark this notification as read');
  }

  return await prisma.transportNotification.update({
    where: { id: notificationId },
    data: { isRead: true }
  });
}

/**
 * Get notifications for a student (for parent or student view)
 * 
 * @param {string} studentId - The student ID
 * @param {string} userId - The requesting user ID (for authorization)
 * @param {object} options - Query options (limit, unreadOnly, etc.)
 */
export async function getStudentNotifications(studentId, userId, options = {}) {
  const { limit = 50, unreadOnly = false } = options;

  // Verify authorization
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      user: true,
      parentLinks: {
        where: { parentUserId: userId }
      }
    }
  });

  if (!student) {
    throw new Error('Student not found');
  }

  const isStudent = student.user.id === userId;
  const isParent = student.parentLinks.length > 0;

  if (!isStudent && !isParent) {
    throw new Error('Unauthorized to view these notifications');
  }

  // Fetch notifications
  const where = {
    studentId,
    ...(unreadOnly && { isRead: false })
  };

  return await prisma.transportNotification.findMany({
    where,
    include: {
      trip: {
        select: {
          id: true,
          routeName: true,
          startTime: true
        }
      },
      pickupPoint: {
        select: {
          id: true,
          name: true,
          address: true
        }
      }
    },
    orderBy: { sentAt: 'desc' },
    take: limit
  });
}

export default {
  checkProximityNotifications,
  sendTripStartedNotifications,
  markNotificationAsRead,
  getStudentNotifications
};
