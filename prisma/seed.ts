import {
  ExecutionStatus,
  Prisma,
  PrismaClient,
  TaskLogLevel,
  TaskStatus,
  TaskType,
} from '@prisma/client';

type SeedExecution = {
  id: string;
  status: ExecutionStatus;
  startedAt?: Date;
  finishedAt?: Date;
  errorCode?: string;
  errorMessage?: string;
  result?: Prisma.InputJsonValue;
};

type SeedLog = {
  executionId?: string;
  correlationId: string;
  level: TaskLogLevel;
  message: string;
  createdAt: Date;
};

type SeedTask = {
  id: string;
  type: TaskType;
  status: TaskStatus;
  payload: Prisma.InputJsonValue;
  scheduleAt?: Date;
  cronExpr?: string;
  idempotencyKey: string;
  retryCount?: number;
  maxRetry?: number;
  retryDelaySeconds?: number;
  timeoutSeconds?: number;
  executions?: SeedExecution[];
  logs?: SeedLog[];
};

const now = new Date();
const minutesFromNow = (minutes: number) =>
  new Date(now.getTime() + minutes * 60 * 1000);

let prisma: PrismaClient;

const seedTasks: SeedTask[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    type: TaskType.EMAIL,
    status: TaskStatus.PENDING,
    payload: {
      to: ['operations@schedule-app.local'],
      subject: 'Daily schedule digest',
      body: 'A new batch of scheduled tasks is ready for review.',
    },
    scheduleAt: minutesFromNow(-5),
    idempotencyKey: 'seed-email-digest',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    type: TaskType.FILE_READ,
    status: TaskStatus.PENDING,
    payload: {
      filePath: 'prisma/schema.prisma',
    },
    scheduleAt: minutesFromNow(30),
    idempotencyKey: 'seed-file-read-schema',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    type: TaskType.FORM_FILL,
    status: TaskStatus.PENDING,
    payload: {
      template:
        'Hello {{name}}, your {{taskType}} task is scheduled for {{window}}.',
      data: {
        name: 'Taylor',
        taskType: 'form fill',
        window: '09:00-10:00',
      },
    },
    cronExpr: '*/15 * * * *',
    idempotencyKey: 'seed-recurring-form-fill',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    type: TaskType.FILE_IMPORT,
    status: TaskStatus.SUCCESS,
    payload: {
      files: [
        'prisma/schema.prisma',
        'prisma/migrations/20260616143000_init/migration.sql',
      ],
    },
    scheduleAt: minutesFromNow(-90),
    idempotencyKey: 'seed-file-import-success',
    executions: [
      {
        id: '10000000-0000-4000-8000-000000000004',
        status: ExecutionStatus.SUCCESS,
        startedAt: minutesFromNow(-89),
        finishedAt: minutesFromNow(-88),
        result: {
          totalFiles: 2,
          success: 2,
          failed: 0,
          errors: [],
        },
      },
    ],
    logs: [
      {
        executionId: '10000000-0000-4000-8000-000000000004',
        correlationId: 'seed-file-import-success-run',
        level: TaskLogLevel.INFO,
        message: 'Task execution started',
        createdAt: minutesFromNow(-89),
      },
      {
        executionId: '10000000-0000-4000-8000-000000000004',
        correlationId: 'seed-file-import-success-run',
        level: TaskLogLevel.INFO,
        message: 'Imported 2 files successfully.',
        createdAt: minutesFromNow(-88),
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    type: TaskType.EMAIL,
    status: TaskStatus.FAILED,
    payload: {
      to: ['invalid-recipient'],
      subject: 'Retry alert',
      body: 'This seeded task demonstrates a failed execution.',
    },
    scheduleAt: minutesFromNow(-45),
    idempotencyKey: 'seed-email-failed',
    retryCount: 3,
    maxRetry: 3,
    executions: [
      {
        id: '10000000-0000-4000-8000-000000000005',
        status: ExecutionStatus.FAILED,
        startedAt: minutesFromNow(-44),
        finishedAt: minutesFromNow(-43),
        errorCode: 'PayloadValidationError',
        errorMessage:
          'Invalid EMAIL payload: to[0] must be a valid email address.',
      },
    ],
    logs: [
      {
        executionId: '10000000-0000-4000-8000-000000000005',
        correlationId: 'seed-email-failed-run',
        level: TaskLogLevel.INFO,
        message: 'Task execution started',
        createdAt: minutesFromNow(-44),
      },
      {
        executionId: '10000000-0000-4000-8000-000000000005',
        correlationId: 'seed-email-failed-run',
        level: TaskLogLevel.ERROR,
        message: 'Task execution failed; max retry reached.',
        createdAt: minutesFromNow(-43),
      },
    ],
  },
  {
    id: '00000000-0000-4000-8000-000000000006',
    type: TaskType.FILE_READ,
    status: TaskStatus.CANCELED,
    payload: {
      filePath: 'prisma/schema.prisma',
    },
    scheduleAt: minutesFromNow(120),
    idempotencyKey: 'seed-file-read-canceled',
    logs: [
      {
        correlationId: 'seed-file-read-canceled',
        level: TaskLogLevel.WARN,
        message: 'Task was canceled before execution.',
        createdAt: minutesFromNow(-10),
      },
    ],
  },
];

function configureDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return;
  }

  const {
    DATABASE_HOST,
    DATABASE_PORT,
    DATABASE_NAME,
    DATABASE_USERNAME,
    DATABASE_PASSWORD,
  } = process.env;

  if (
    !DATABASE_HOST ||
    !DATABASE_PORT ||
    !DATABASE_NAME ||
    !DATABASE_USERNAME ||
    !DATABASE_PASSWORD
  ) {
    return;
  }

  const username = encodeURIComponent(DATABASE_USERNAME);
  const password = encodeURIComponent(DATABASE_PASSWORD);
  const database = encodeURIComponent(DATABASE_NAME);

  process.env.DATABASE_URL = `postgresql://${username}:${password}@${DATABASE_HOST}:${DATABASE_PORT}/${database}?schema=public`;
}

async function seedTask(task: SeedTask) {
  await prisma.$transaction(async (tx) => {
    const scheduleTask = await tx.scheduleTask.upsert({
      where: { idempotencyKey: task.idempotencyKey },
      create: {
        id: task.id,
        type: task.type,
        status: task.status,
        payload: task.payload,
        scheduleAt: task.scheduleAt,
        cronExpr: task.cronExpr,
        idempotencyKey: task.idempotencyKey,
        retryCount: task.retryCount ?? 0,
        maxRetry: task.maxRetry ?? 3,
        retryDelaySeconds: task.retryDelaySeconds ?? 60,
        timeoutSeconds: task.timeoutSeconds ?? 300,
      },
      update: {
        type: task.type,
        status: task.status,
        payload: task.payload,
        scheduleAt: task.scheduleAt,
        cronExpr: task.cronExpr,
        retryCount: task.retryCount ?? 0,
        maxRetry: task.maxRetry ?? 3,
        retryDelaySeconds: task.retryDelaySeconds ?? 60,
        timeoutSeconds: task.timeoutSeconds ?? 300,
      },
    });

    await tx.taskLog.deleteMany({ where: { taskId: scheduleTask.id } });
    await tx.taskExecution.deleteMany({ where: { taskId: scheduleTask.id } });

    for (const execution of task.executions ?? []) {
      await tx.taskExecution.create({
        data: {
          id: execution.id,
          taskId: scheduleTask.id,
          status: execution.status,
          startedAt: execution.startedAt,
          finishedAt: execution.finishedAt,
          errorCode: execution.errorCode,
          errorMessage: execution.errorMessage,
          result: execution.result,
        },
      });
    }

    for (const log of task.logs ?? []) {
      await tx.taskLog.create({
        data: {
          taskId: scheduleTask.id,
          executionId: log.executionId,
          correlationId: log.correlationId,
          level: log.level,
          message: log.message,
          createdAt: log.createdAt,
        },
      });
    }
  });
}

async function main() {
  configureDatabaseUrl();
  prisma = new PrismaClient();

  for (const task of seedTasks) {
    await seedTask(task);
  }

  console.log(`Seeded ${seedTasks.length} schedule tasks.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma?.$disconnect();
  });
