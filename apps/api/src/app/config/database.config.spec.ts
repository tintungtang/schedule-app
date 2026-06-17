import {
  buildDatabaseUrl,
  loadDatabaseConfig,
  validateDatabaseEnvironment,
} from './database.config';

describe('database config', () => {
  const env = {
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: '5432',
    DATABASE_NAME: 'scheduler_db',
    DATABASE_USERNAME: 'scheduler',
    DATABASE_PASSWORD: 'scheduler',
  };

  it('loads database config from individual environment variables', () => {
    expect(loadDatabaseConfig(env)).toEqual({
      host: 'localhost',
      port: 5432,
      database: 'scheduler_db',
      username: 'scheduler',
      password: 'scheduler',
    });
  });

  it('builds the database connection string from database config', () => {
    expect(buildDatabaseUrl(loadDatabaseConfig(env))).toBe(
      'postgresql://scheduler:scheduler@localhost:5432/scheduler_db?schema=public',
    );
  });

  it('adds DATABASE_URL during environment validation', () => {
    expect(validateDatabaseEnvironment(env)).toMatchObject({
      ...env,
      DATABASE_URL:
        'postgresql://scheduler:scheduler@localhost:5432/scheduler_db?schema=public',
    });
  });

  it('fails fast when required values are missing', () => {
    expect(() =>
      loadDatabaseConfig({
        ...env,
        DATABASE_PASSWORD: '',
      }),
    ).toThrow('Missing required database configuration: DATABASE_PASSWORD');
  });

  it('fails fast when the port is invalid', () => {
    expect(() =>
      loadDatabaseConfig({
        ...env,
        DATABASE_PORT: 'not-a-port',
      }),
    ).toThrow('DATABASE_PORT must be a valid TCP port number.');
  });
});
