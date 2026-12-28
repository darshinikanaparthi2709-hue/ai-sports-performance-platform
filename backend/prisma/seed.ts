import { PrismaClient, TrainingIntensity, TrainingStatus, UserRole, RecommendationPriority, RecommendationStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding AthletiQ database...');

  const passwordHash = await bcrypt.hash('Demo@12345', 10);

  // 1. Sports
  const sportsData = [
    {
      name: 'Track & Field',
      category: 'Athletics',
      description: 'Sprints, middle/long distance, hurdles, and field disciplines.',
      primaryMetrics: ['100m Sprint (s)', 'VO2 Max (mL/kg/min)', 'Vertical Jump (cm)', 'Stride Length (m)'],
      icon: 'zap',
    },
    {
      name: 'Football (Soccer)',
      category: 'Team Sports',
      description: 'Pitch endurance, sprint speed, agility, and tactical execution.',
      primaryMetrics: ['Top Speed (km/h)', 'Yo-Yo IR1 (m)', 'Pass Accuracy (%)', 'Distance Covered (km)'],
      icon: 'trophy',
    },
    {
      name: 'Basketball',
      category: 'Team Sports',
      description: 'Explosive jumping, lateral agility, shooting efficiency, and conditioning.',
      primaryMetrics: ['Vertical Jump (cm)', 'Lane Agility (s)', '3PT Accuracy (%)', 'Wing Span (cm)'],
      icon: 'activity',
    },
    {
      name: 'Swimming',
      category: 'Aquatics',
      description: 'Stroke efficiency, aerobic threshold, and race split consistency.',
      primaryMetrics: ['100m Freestyle (s)', 'SWOLF Score', 'Stroke Rate (spm)', 'Lactate Threshold (m/s)'],
      icon: 'waves',
    },
    {
      name: 'Badminton',
      category: 'Racket Sports',
      description: 'Court coverage speed, smash velocity, reaction latency, and stamina.',
      primaryMetrics: ['Smash Speed (km/h)', 'Reaction Time (ms)', 'Shuttle Run (s)', 'VO2 Max (mL/kg/min)'],
      icon: 'target',
    },
  ];

  const sports: Record<string, { id: string; name: string }> = {};
  for (const s of sportsData) {
    const record = await prisma.sport.upsert({
      where: { name: s.name },
      update: s,
      create: s,
    });
    sports[s.name] = record;
  }

  // 2. Users (Athletes, Coach, Recruiter)
  const athleteUser1 = await prisma.user.upsert({
    where: { email: 'athlete@athletiq.demo' },
    update: {},
    create: {
      email: 'athlete@athletiq.demo',
      passwordHash,
      fullName: 'Aarav Mehta',
      role: UserRole.ATHLETE,
      bio: 'National collegiate 100m/200m sprinter focused on explosive starts and biomechanics.',
    },
  });

  const athleteUser2 = await prisma.user.upsert({
    where: { email: 'maya.lin@athletiq.demo' },
    update: {},
    create: {
      email: 'maya.lin@athletiq.demo',
      passwordHash,
      fullName: 'Maya Lin',
      role: UserRole.ATHLETE,
      bio: 'Point guard combining perimeter shooting efficiency with high-intensity court vision.',
    },
  });

  const athleteUser3 = await prisma.user.upsert({
    where: { email: 'rohan.kapoor@athletiq.demo' },
    update: {},
    create: {
      email: 'rohan.kapoor@athletiq.demo',
      passwordHash,
      fullName: 'Rohan Kapoor',
      role: UserRole.ATHLETE,
      bio: 'Box-to-box midfielder specializing in high-pressing aerobic recovery.',
    },
  });

  const coachUser = await prisma.user.upsert({
    where: { email: 'coach@athletiq.demo' },
    update: {},
    create: {
      email: 'coach@athletiq.demo',
      passwordHash,
      fullName: 'Coach Elena Vance',
      role: UserRole.COACH,
      bio: 'NSCA CSCS performance director with 12 years coaching collegiate and pro athletes.',
    },
  });

  await prisma.user.upsert({
    where: { email: 'recruiter@athletiq.demo' },
    update: {},
    create: {
      email: 'recruiter@athletiq.demo',
      passwordHash,
      fullName: 'Marcus Reid',
      role: UserRole.RECRUITER,
      bio: 'Lead talent scout evaluating emerging varsity and semi-pro prospects across Asia & Europe.',
    },
  });

  // 3. Profiles
  const athlete1 = await prisma.athlete.upsert({
    where: { userId: athleteUser1.id },
    update: {},
    create: {
      userId: athleteUser1.id,
      sportId: sports['Track & Field'].id,
      position: '100m / 200m Sprinter',
      age: 21,
      heightCm: 179.5,
      weightKg: 74.2,
      dominantSide: 'Right',
      experienceYears: 6,
      location: 'Bengaluru, IN',
      clubTeam: 'Apex University Track Club',
      careerLevel: 'Collegiate',
      readinessScore: 86.5,
      profileHeadline: 'Sub-10.6 prospect with 92nd percentile block acceleration',
      isDiscoverable: true,
    },
  });

  const athlete2 = await prisma.athlete.upsert({
    where: { userId: athleteUser2.id },
    update: {},
    create: {
      userId: athleteUser2.id,
      sportId: sports['Basketball'].id,
      position: 'Point Guard',
      age: 20,
      heightCm: 173.0,
      weightKg: 65.0,
      dominantSide: 'Right',
      experienceYears: 7,
      location: 'Singapore, SG',
      clubTeam: 'Harbor State Falcons',
      careerLevel: 'Semi-Pro',
      readinessScore: 91.0,
      profileHeadline: 'High-IQ floor general · 41% career 3PT shooter',
      isDiscoverable: true,
    },
  });

  const athlete3 = await prisma.athlete.upsert({
    where: { userId: athleteUser3.id },
    update: {},
    create: {
      userId: athleteUser3.id,
      sportId: sports['Football (Soccer)'].id,
      position: 'Central Midfielder',
      age: 22,
      heightCm: 181.0,
      weightKg: 76.5,
      dominantSide: 'Left',
      experienceYears: 9,
      location: 'Mumbai, IN',
      clubTeam: 'Metro United Reserves',
      careerLevel: 'Semi-Pro',
      readinessScore: 82.0,
      profileHeadline: 'Engine midfielder · 12.1 km/match avg · 89% pass completion',
      isDiscoverable: true,
    },
  });

  const coach = await prisma.coach.upsert({
    where: { userId: coachUser.id },
    update: {},
    create: {
      userId: coachUser.id,
      sportId: sports['Track & Field'].id,
      specialization: 'Speed, Biomechanics & Load Management',
      certifications: 'CSCS, USATF Level 2',
      yearsExperience: 12,
      organization: 'Apex Performance Lab',
      hourlyRate: 85.0,
      verified: true,
    },
  });

  // 4. Performance records (only insert if none exist for athlete1 to keep seed idempotent)
  const existingPerf = await prisma.performance.count({ where: { athleteId: athlete1.id } });
  if (existingPerf === 0) {
    const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);
    await prisma.performance.createMany({
      data: [
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: '100m Sprint', metricCategory: 'Speed', value: 10.92, unit: 's', benchmarkValue: 10.6, percentile: 74, recordedAt: daysAgo(45), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: '100m Sprint', metricCategory: 'Speed', value: 10.81, unit: 's', benchmarkValue: 10.6, percentile: 81, recordedAt: daysAgo(30), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: '100m Sprint', metricCategory: 'Speed', value: 10.74, unit: 's', benchmarkValue: 10.6, percentile: 86, recordedAt: daysAgo(12), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: '100m Sprint', metricCategory: 'Speed', value: 10.68, unit: 's', benchmarkValue: 10.6, percentile: 90, recordedAt: daysAgo(3), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: 'Vertical Jump', metricCategory: 'Power', value: 68.5, unit: 'cm', benchmarkValue: 74.0, percentile: 78, recordedAt: daysAgo(18), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: 'VO2 Max', metricCategory: 'Endurance', value: 57.4, unit: 'mL/kg/min', benchmarkValue: 64.0, percentile: 52, recordedAt: daysAgo(10), recordedById: coachUser.id },
        { athleteId: athlete1.id, sportId: sports['Track & Field'].id, metricName: 'Reaction Time', metricCategory: 'Agility', value: 142, unit: 'ms', benchmarkValue: 130, percentile: 84, recordedAt: daysAgo(6), recordedById: coachUser.id },
        { athleteId: athlete2.id, sportId: sports['Basketball'].id, metricName: 'Vertical Jump', metricCategory: 'Power', value: 71.2, unit: 'cm', benchmarkValue: 70.0, percentile: 92, recordedAt: daysAgo(8), recordedById: coachUser.id },
        { athleteId: athlete2.id, sportId: sports['Basketball'].id, metricName: '3PT Accuracy', metricCategory: 'Accuracy', value: 41.8, unit: '%', benchmarkValue: 38.0, percentile: 95, recordedAt: daysAgo(4), recordedById: coachUser.id },
        { athleteId: athlete3.id, sportId: sports['Football (Soccer)'].id, metricName: 'Yo-Yo IR1', metricCategory: 'Endurance', value: 2180, unit: 'm', benchmarkValue: 2200, percentile: 88, recordedAt: daysAgo(5), recordedById: coachUser.id },
      ],
    });
  }

  // 5. Training Sessions
  const existingSessions = await prisma.trainingSession.count({ where: { athleteId: athlete1.id } });
  if (existingSessions === 0) {
    const daysOffset = (d: number) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);
    await prisma.trainingSession.createMany({
      data: [
        { athleteId: athlete1.id, coachId: coach.id, sportId: sports['Track & Field'].id, title: 'Block Starts & 30m Acceleration', sessionType: 'Speed Work', durationMinutes: 75, intensity: TrainingIntensity.HIGH, rpe: 8, caloriesBurned: 640, distanceKm: 2.8, status: TrainingStatus.COMPLETED, scheduledAt: daysOffset(-2), completedAt: daysOffset(-2), notes: 'Crisp hip projection on reps 3–6.' },
        { athleteId: athlete1.id, coachId: coach.id, sportId: sports['Track & Field'].id, title: 'Aerobic Tempo Flush', sessionType: 'Recovery', durationMinutes: 45, intensity: TrainingIntensity.LOW, rpe: 4, caloriesBurned: 380, distanceKm: 5.5, status: TrainingStatus.COMPLETED, scheduledAt: daysOffset(-5), completedAt: daysOffset(-5), notes: 'Felt loose; minimal hamstring tightness.' },
        { athleteId: athlete1.id, coachId: coach.id, sportId: sports['Track & Field'].id, title: 'Olympic Lifts & Plyometrics', sessionType: 'Strength', durationMinutes: 80, intensity: TrainingIntensity.HIGH, rpe: 8, caloriesBurned: 590, status: TrainingStatus.COMPLETED, scheduledAt: daysOffset(-9), completedAt: daysOffset(-9), notes: 'Power clean PR at 1.25x bodyweight.' },
        { athleteId: athlete1.id, coachId: coach.id, sportId: sports['Track & Field'].id, title: 'Max Velocity Flying 20s', sessionType: 'Speed Work', durationMinutes: 70, intensity: TrainingIntensity.MAX, rpe: 9, caloriesBurned: 610, distanceKm: 2.4, status: TrainingStatus.COMPLETED, scheduledAt: daysOffset(-15), completedAt: daysOffset(-15) },
        { athleteId: athlete1.id, coachId: coach.id, sportId: sports['Track & Field'].id, title: 'Speed Endurance 150m Repeats', sessionType: 'Conditioning', durationMinutes: 65, intensity: TrainingIntensity.HIGH, rpe: null, status: TrainingStatus.PLANNED, scheduledAt: daysOffset(2), notes: 'Focus on relaxed shoulders through 120m mark.' },
        { athleteId: athlete2.id, coachId: coach.id, sportId: sports['Basketball'].id, title: 'Off-Dribble 3PT & Lateral Agility', sessionType: 'Skill Work', durationMinutes: 90, intensity: TrainingIntensity.MODERATE, rpe: 7, caloriesBurned: 720, status: TrainingStatus.COMPLETED, scheduledAt: daysOffset(-1), completedAt: daysOffset(-1) },
      ],
    });
  }

  // 6. Achievements
  const existingAch = await prisma.achievement.count({ where: { athleteId: athlete1.id } });
  if (existingAch === 0) {
    await prisma.achievement.createMany({
      data: [
        { athleteId: athlete1.id, title: 'Inter-University 100m Gold Medal', category: 'Competition', eventName: 'All-India Inter-University Meet', rankResult: '1st Place (10.68s)', achievedAt: new Date('2026-10-18'), description: 'Season personal best in finals with +0.8 m/s tailwind.', verified: true },
        { athleteId: athlete1.id, title: '4×100m Relay Regional Record', category: 'Record', eventName: 'South Zone Athletics Championship', rankResult: 'Record Holder (39.84s)', achievedAt: new Date('2026-08-22'), description: 'Anchored final leg for Apex University squad.', verified: true },
        { athleteId: athlete2.id, title: 'Conference MVP & All-Defensive First Team', category: 'Award', eventName: 'Premier Collegiate League', rankResult: 'MVP', achievedAt: new Date('2026-11-05'), description: 'Led league in assists per game (7.4) and steal rate.', verified: true },
      ],
    });
  }

  // 7. Initial AI Recommendations
  const existingRecs = await prisma.recommendation.count({ where: { athleteId: athlete1.id } });
  if (existingRecs === 0) {
    await prisma.recommendation.createMany({
      data: [
        {
          athleteId: athlete1.id,
          generatedBy: 'engine:sports-science-v1',
          category: 'Weakness Remediation',
          priority: RecommendationPriority.HIGH,
          title: 'Elevate VO2 Max Aerobic Base for Faster Recovery',
          rationale: 'VO2 Max sits at the 52nd percentile (57.4 mL/kg/min vs. 64.0 target), trailing your 90th percentile 100m speed.',
          actionSteps: [
            'Insert two 20-minute extensive tempo grass runs (65–70% effort) per week.',
            'Limit walk-back rests between 150m repeats to 3 minutes during base phase.',
            'Re-assess aerobic threshold in 4 weeks.',
          ],
          focusMetrics: ['VO2 Max', 'Endurance'],
          status: RecommendationStatus.ACTIVE,
          confidenceScore: 0.88,
        },
        {
          athleteId: athlete1.id,
          generatedBy: 'engine:sports-science-v1',
          category: 'Career & Scouting Readiness',
          priority: RecommendationPriority.MEDIUM,
          title: 'Maintain Peak Visibility Before Spring Trials',
          rationale: 'Your verified medals and 90th percentile sprint trend make your profile competitive for semi-pro invites.',
          actionSteps: [
            'Keep video posture analyses updated every 2 weeks.',
            'Log upcoming 150m speed-endurance time trials.',
            'Confirm discoverability toggle remains enabled in Profile Settings.',
          ],
          focusMetrics: ['Readiness Score', '100m Sprint'],
          status: RecommendationStatus.ACCEPTED,
          confidenceScore: 0.83,
        },
      ],
    });
  }

  console.log('Seed complete! Demo login password for all accounts: Demo@12345');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
