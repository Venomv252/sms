require('dotenv').config();

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding sports and clubs data...");

  // Get a school to use
  const school = await prisma.school.findFirst();
  if (!school) {
    console.log("No school found, skipping sports seed");
    return;
  }

  const academicYear = "2025";

  // Create clubs
  const clubs = [
    {
      name: "Senior Cricket XI",
      category: "SPORTS",
      description: "First XI Varsity Squad for cricket enthusiasts and competitive players",
      schedule: "Tue & Thu • 3:45 PM",
      venue: "Greenwood Field A",
      maxMembers: 25,
      requiresAudition: false,
      schoolId: school.id,
      academicYear
    },
    {
      name: "Algorithmic Coding & Robotics Guild",
      category: "TECHNOLOGY",
      description: "Advanced STEM Lab 4 • Regional Science Fair Track for robotics and programming",
      schedule: "Mon & Wed • 4:00 PM",
      venue: "Robotics Bay – Lab 4",
      maxMembers: 20,
      requiresAudition: false,
      schoolId: school.id,
      academicYear
    },
    {
      name: "Model United Nations Society",
      category: "DEBATE",
      description: "Audio-Visual Hall & Parliamentary Library for MUN simulations and debates",
      schedule: "Friday • 3:30 – 5:00 PM",
      venue: "Audio-Visual Hall",
      maxMembers: 30,
      requiresAudition: false,
      schoolId: school.id,
      academicYear
    },
    {
      name: "Astronomy & Space Club",
      category: "SCIENCE",
      description: "Night sky observations with 4-inch Dobsonian telescopes and satellite telemetry tracking",
      schedule: "Every other Saturday • 7:00 PM",
      venue: "School Observatory",
      maxMembers: 20,
      requiresAudition: false,
      schoolId: school.id,
      academicYear
    },
    {
      name: "Eco-Warriors Environmental",
      category: "ENVIRONMENT",
      description: "Campus botanical audit, water conservation, and hydroponics pilot project",
      schedule: "Wed & Fri • 3:30 PM",
      venue: "Eco Garden",
      maxMembers: 25,
      requiresAudition: false,
      schoolId: school.id,
      academicYear
    },
    {
      name: "Classical Music & Choir",
      category: "MUSIC",
      description: "Vocal ensemble; Indian classical raga and string orchestrations for annual Founder's Day",
      schedule: "Tue & Thu • 4:00 PM",
      venue: "Music Hall",
      maxMembers: null,
      requiresAudition: true,
      schoolId: school.id,
      academicYear
    }
  ];

  for (const clubData of clubs) {
    // Check if club exists
    const existing = await prisma.club.findFirst({
      where: { 
        name: clubData.name,
        schoolId: school.id
      }
    });

    if (existing) {
      await prisma.club.update({
        where: { id: existing.id },
        data: clubData
      });
    } else {
      await prisma.club.create({
        data: clubData
      });
    }
  }

  console.log(`Created ${clubs.length} clubs`);

  // Get some students
  const students = await prisma.student.findMany({
    take: 10,
    include: { user: true }
  });

  if (students.length === 0) {
    console.log("No students found, skipping club memberships");
    return;
  }

  // Get created clubs
  const createdClubs = await prisma.club.findMany({
    where: { schoolId: school.id }
  });

  // Assign first 3 students to clubs
  if (students.length > 0) {
    const student1 = students[0];
    
    // Student 1: Cricket (Vice Captain), Robotics (Team Lead), Model UN (Delegate)
    const cricketClub = createdClubs.find(c => c.name.includes("Cricket"));
    const roboticsClub = createdClubs.find(c => c.name.includes("Robotics"));
    const munClub = createdClubs.find(c => c.name.includes("Model United"));

    if (cricketClub) {
      await prisma.clubMember.upsert({
        where: {
          clubId_studentId: {
            clubId: cricketClub.id,
            studentId: student1.id
          }
        },
        update: {},
        create: {
          clubId: cricketClub.id,
          studentId: student1.id,
          role: "VICE_CAPTAIN",
          status: "ACTIVE",
          achievements: "Led team to victory in inter-school tournament"
        }
      });
    }

    if (roboticsClub) {
      await prisma.clubMember.upsert({
        where: {
          clubId_studentId: {
            clubId: roboticsClub.id,
            studentId: student1.id
          }
        },
        update: {},
        create: {
          clubId: roboticsClub.id,
          studentId: student1.id,
          role: "TEAM_LEAD",
          status: "ACTIVE",
          achievements: "CBSE Science Fair Regional Qualifier"
        }
      });
    }

    if (munClub) {
      await prisma.clubMember.upsert({
        where: {
          clubId_studentId: {
            clubId: munClub.id,
            studentId: student1.id
          }
        },
        update: {},
        create: {
          clubId: munClub.id,
          studentId: student1.id,
          role: "MEMBER",
          status: "ACTIVE",
          achievements: "Delegate: Security Council"
        }
      });
    }

    // Add sports achievements for student 1
    await prisma.sportsAchievement.create({
      data: {
        studentId: student1.id,
        achievementType: "QUALIFIER",
        title: "100m Dash Qualifier",
        description: "Qualified for Annual Track & Field Athletics Meet",
        points: 25,
        eventDate: new Date("2025-02-15"),
        academicYear
      }
    });

    await prisma.sportsAchievement.create({
      data: {
        studentId: student1.id,
        achievementType: "QUALIFIER",
        title: "Long Jump Qualifier",
        description: "Qualified for Annual Track & Field Athletics Meet",
        points: 25,
        eventDate: new Date("2025-02-15"),
        academicYear
      }
    });

    await prisma.sportsAchievement.create({
      data: {
        studentId: student1.id,
        achievementType: "MATCH_WIN",
        title: "Cricket Match Win vs DPS",
        description: "Opening batsman - scored 85 runs",
        points: 50,
        eventDate: new Date("2025-02-20"),
        academicYear
      }
    });

    await prisma.sportsAchievement.create({
      data: {
        studentId: student1.id,
        achievementType: "TOURNAMENT",
        title: "Robotics Regional Winner",
        description: "First place in CBSE Science Fair robotics category",
        points: 45,
        eventDate: new Date("2025-02-10"),
        academicYear
      }
    });

    console.log(`Created club memberships and achievements for student: ${student1.user.firstName}`);
  }

  // Create upcoming events
  const events = [
    {
      title: "Football Semi-Final vs Ruby Lions",
      description: "School Team vs Ruby Lions - Roster Confirmed",
      eventType: "MATCH",
      eventDate: new Date("2025-02-28T15:45:00"),
      venue: "Turf Arena A",
      opponent: "Ruby Lions",
      schoolId: school.id,
      status: "SCHEDULED"
    },
    {
      title: "Trophy Debate - Parliamentary Format",
      description: "Annual debate competition with open audience seating",
      eventType: "COMPETITION",
      eventDate: new Date("2025-03-04T14:15:00"),
      venue: "Main Auditorium",
      clubId: createdClubs.find(c => c.name.includes("Model United"))?.id,
      schoolId: school.id,
      status: "SCHEDULED"
    },
    {
      title: "62nd Annual Track & Field Athletics Meet",
      description: "Major Championship - Points Multiplier x2",
      eventType: "TOURNAMENT",
      eventDate: new Date("2025-03-15T08:30:00"),
      venue: "Olympic Track Complex",
      schoolId: school.id,
      status: "SCHEDULED"
    },
    {
      title: "Cricket Practice - Net Session",
      description: "Regular practice for all Senior XI members",
      eventType: "PRACTICE",
      eventDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
      venue: "Greenwood Field A",
      clubId: createdClubs.find(c => c.name.includes("Cricket"))?.id,
      schoolId: school.id,
      status: "SCHEDULED"
    },
    {
      title: "Robotics Workshop - Autonomous Navigation",
      description: "Advanced workshop on robot navigation algorithms",
      eventType: "MEETING",
      eventDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      venue: "Robotics Bay – Lab 4",
      clubId: createdClubs.find(c => c.name.includes("Robotics"))?.id,
      schoolId: school.id,
      status: "SCHEDULED"
    }
  ];

  for (const eventData of events) {
    await prisma.event.create({
      data: eventData
    });
  }

  console.log(`Created ${events.length} events`);
  console.log("Sports and clubs seeding completed!");
}

main()
  .catch((e) => {
    console.error("Error seeding sports data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
