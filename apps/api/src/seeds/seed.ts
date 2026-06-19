import 'reflect-metadata';
import dataSource from '../config/data-source';
import { nanoid } from 'nanoid';
import { Admin, EntitySessionStatus, QuizSession, Question, Round } from '../entities';
import { hashSecret } from '../common/crypto';

const WEDDING_QUESTIONS_ROUND_1 = [
  'Где познакомились жених и невеста?',
  'Кто первым признался в любви?',
  'Какой любимый фильм пары?',
];

const WEDDING_QUESTIONS_ROUND_2 = [
  'Кто дольше собирается на выход?',
  'Куда пара мечтает поехать в путешествие?',
  'Кто чаще опаздывает?',
  'Какое блюдо лучше всего готовит пара?',
];

import { loadEnv } from '../config/load-env';

loadEnv();

async function seedQuestionsForRound(
  questionRepo: ReturnType<typeof dataSource.getRepository<Question>>,
  roundId: string,
  texts: string[],
) {
  for (let i = 0; i < texts.length; i++) {
    const question = questionRepo.create({
      roundId,
      text: texts[i],
      order: i + 1,
      durationSeconds: 30,
    });
    await questionRepo.save(question);
  }
}

async function seed() {
  await dataSource.initialize();

  const sessionRepo = dataSource.getRepository(QuizSession);
  const questionRepo = dataSource.getRepository(Question);
  const roundRepo = dataSource.getRepository(Round);
  const adminRepo = dataSource.getRepository(Admin);

  const existingAdmin = await adminRepo.findOne({ where: {} });
  if (!existingAdmin?.codeHash) {
    const code = process.env.ADMIN_CODE || 'wedding';
    const admin =
      existingAdmin ??
      adminRepo.create({
        username: 'admin',
      });
    admin.codeHash = hashSecret(code);
    await adminRepo.save(admin);
    console.log('Created admin with hashed access code');
  }

  const existingQuestions = await questionRepo.count();
  if (existingQuestions === 0) {
    let round1 = await roundRepo.findOne({ where: { order: 1 } });
    if (!round1) {
      round1 = await roundRepo.save(
        roundRepo.create({ title: 'Знакомство', order: 1 }),
      );
    } else {
      round1.title = 'Знакомство';
      await roundRepo.save(round1);
    }

    let round2 = await roundRepo.findOne({ where: { order: 2 } });
    if (!round2) {
      round2 = await roundRepo.save(roundRepo.create({ title: 'О паре', order: 2 }));
    }

    await seedQuestionsForRound(questionRepo, round1.id, WEDDING_QUESTIONS_ROUND_1);
    await seedQuestionsForRound(questionRepo, round2.id, WEDDING_QUESTIONS_ROUND_2);
    console.log('Created 2 rounds with demo questions');
  } else {
    console.log(`Questions already exist (${existingQuestions}), skipping question seed`);
  }

  const slug = 'demo-' + nanoid(4);
  const session = sessionRepo.create({
    slug,
    status: EntitySessionStatus.WAITING,
  });
  await sessionRepo.save(session);

  console.log('Seed complete!');
  console.log(`Demo session slug: ${slug}`);
  const webPort = process.env.WEB_PORT || '3002';
  const webUrl = process.env.FRONTEND_URL || `http://localhost:${webPort}`;
  console.log(`Admin URL: ${webUrl}/admin/session/${slug}`);
  console.log(`Player URL: ${webUrl}/quiz/${slug}`);

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
