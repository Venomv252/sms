import { Router } from "express";
import prisma from "../config/prisma.js";
import { auth } from "../middleware/auth.js";

const router = Router();
router.use(auth);

// Get student's sports/clubs data
router.get("/me", async (req, res, next) => {
  try {
    if (req.user.role !== "STUDENT") {
      return res.status(403).json({ message: "Students only" });
    }

    const student = await prisma.student.findUnique({
      where: { userId: req.user.id },
      include: {
        clubMemberships: {
          where: { status: "ACTIVE" },
          include: {
            club: {
              select: {
                id: true,
                name: true,
                category: true,
                description: true,
                schedule: true,
                venue: true,
                teacherInCharge: true,
                academicYear: true
              }
            }
          },
          orderBy: { joinedDate: 'desc' }
        },
        sportsAchievements: {
          where: {
            academicYear: new Date().getFullYear().toString()
          },
          orderBy: { eventDate: 'desc' }
        }
      }
    });

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    // Get total sports merit points
    const totalPoints = student.sportsAchievements.reduce(
      (sum, achievement) => sum + achievement.points,
      0
    );

    // Get upcoming events for student's clubs
    const clubIds = student.clubMemberships.map(m => m.clubId);
    const upcomingEvents = await prisma.event.findMany({
      where: {
        clubId: { in: clubIds },
        eventDate: { gte: new Date() },
        status: { in: ['SCHEDULED', 'ONGOING'] }
      },
      include: {
        club: {
          select: {
            name: true,
            category: true
          }
        }
      },
      orderBy: { eventDate: 'asc' },
      take: 10
    });

    res.json({
      data: {
        student,
        clubMemberships: student.clubMemberships,
        sportsAchievements: student.sportsAchievements,
        totalPoints,
        upcomingEvents
      }
    });
  } catch (e) {
    next(e);
  }
});

// Get available clubs to join
router.get("/clubs/available", async (req, res, next) => {
  try {
    if (req.user.role !== "STUDENT") {
      return res.status(403).json({ message: "Students only" });
    }

    const student = await prisma.student.findUnique({
      where: { userId: req.user.id },
      select: {
        id: true,
        clubMemberships: {
          where: { status: "ACTIVE" },
          select: { clubId: true }
        }
      }
    });

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    // Get clubs student is not already a member of
    const enrolledClubIds = student.clubMemberships.map(m => m.clubId);
    
    const availableClubs = await prisma.club.findMany({
      where: {
        isActive: true,
        NOT: {
          id: { in: enrolledClubIds }
        }
      },
      include: {
        _count: {
          select: {
            members: {
              where: { status: "ACTIVE" }
            }
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    // Calculate filled seats for each club
    const clubsWithSeats = availableClubs.map(club => ({
      ...club,
      filledSeats: club._count.members,
      availableSeats: club.maxMembers ? club.maxMembers - club._count.members : null
    }));

    res.json({ data: clubsWithSeats });
  } catch (e) {
    next(e);
  }
});

// Get all upcoming sports events/fixtures
router.get("/events/upcoming", async (req, res, next) => {
  try {
    if (req.user.role !== "STUDENT") {
      return res.status(403).json({ message: "Students only" });
    }

    const events = await prisma.event.findMany({
      where: {
        eventDate: { gte: new Date() },
        status: { in: ['SCHEDULED', 'ONGOING'] }
      },
      include: {
        club: {
          select: {
            name: true,
            category: true
          }
        }
      },
      orderBy: { eventDate: 'asc' },
      take: 20
    });

    res.json({ data: events });
  } catch (e) {
    next(e);
  }
});

export default router;
