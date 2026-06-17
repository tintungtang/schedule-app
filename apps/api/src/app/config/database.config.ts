import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

const REQUIRED_DATABASE_ENV_VARS = [
  'DATABASE_HOST',
  'DATABASE_PORT',
  'DATABASE_NAME',
  'DATABASE_USERNAME',
  'DATABASE_PASSWORD',
] as const;

type DatabaseEnvironment = Record<string, string | undefined>;

export const databaseConfig = registerAs('database', () =>
  loadDatabaseConfig(process.env),
);

export function loadDatabaseConfig(
  source: DatabaseEnvironment,
): DatabaseConfig {
  const missingKeys = REQUIRED_DATABASE_ENV_VARS.filter(
    (key) => !source[key]?.trim(),
  );

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing required database configuration: ${missingKeys.join(', ')}`,
    );
  }

  const port = Number(source.DATABASE_PORT);

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('DATABASE_PORT must be a valid TCP port number.');
  }

  return {
    host: source.DATABASE_HOST as string,
    port,
    database: source.DATABASE_NAME as string,
    username: source.DATABASE_USERNAME as string,
    password: source.DATABASE_PASSWORD as string,
  };
}

export function buildDatabaseUrl(config: DatabaseConfig): string {
  const username = encodeURIComponent(config.username);
  const password = encodeURIComponent(config.password);
  const database = encodeURIComponent(config.database);

  return `postgresql://${username}:${password}@${config.host}:${config.port}/${database}?schema=public`;
}

export function validateDatabaseEnvironment(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const database = loadDatabaseConfig(config as DatabaseEnvironment);

  return {
    ...config,
    DATABASE_URL: buildDatabaseUrl(database),
  };
}
