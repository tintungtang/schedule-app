const cronFieldRanges = [
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31 },
  { min: 1, max: 12 },
  { min: 0, max: 6 },
] as const;

export function getNextCronRun(cronExpr: string, from = new Date()) {
  const fields = parseCronExpression(cronExpr);
  const candidate = new Date(from);

  candidate.setSeconds(0, 0);
  candidate.setMinutes(candidate.getMinutes() + 1);

  const deadline = new Date(from);
  deadline.setFullYear(deadline.getFullYear() + 1);

  while (candidate <= deadline) {
    if (
      fields.minutes.has(candidate.getMinutes()) &&
      fields.hours.has(candidate.getHours()) &&
      fields.daysOfMonth.has(candidate.getDate()) &&
      fields.months.has(candidate.getMonth() + 1) &&
      fields.daysOfWeek.has(candidate.getDay())
    ) {
      return candidate;
    }

    candidate.setMinutes(candidate.getMinutes() + 1);
  }

  throw new Error('Cron expression has no matching run within one year.');
}

function parseCronExpression(cronExpr: string) {
  const parts = cronExpr.trim().split(/\s+/);

  if (parts.length !== 5) {
    throw new Error('Cron expression must contain exactly five fields.');
  }

  return {
    minutes: parseField(parts[0], cronFieldRanges[0]),
    hours: parseField(parts[1], cronFieldRanges[1]),
    daysOfMonth: parseField(parts[2], cronFieldRanges[2]),
    months: parseField(parts[3], cronFieldRanges[3]),
    daysOfWeek: parseField(parts[4], cronFieldRanges[4]),
  };
}

function parseField(
  field: string,
  range: {
    min: number;
    max: number;
  },
) {
  const values = new Set<number>();

  for (const segment of field.split(',')) {
    if (segment.trim().length === 0) {
      throw new Error('Cron expression contains an empty field segment.');
    }

    addSegment(values, segment, range);
  }

  return values;
}

function addSegment(
  values: Set<number>,
  segment: string,
  range: {
    min: number;
    max: number;
  },
) {
  const [base, stepText] = segment.split('/');
  const step = stepText === undefined ? 1 : Number(stepText);

  if (!Number.isInteger(step) || step < 1) {
    throw new Error('Cron expression step must be a positive integer.');
  }

  const [start, end] = resolveBounds(base, range);

  for (let value = start; value <= end; value += step) {
    values.add(value);
  }
}

function resolveBounds(
  base: string,
  range: {
    min: number;
    max: number;
  },
) {
  if (base === '*') {
    return [range.min, range.max] as const;
  }

  if (base.includes('-')) {
    const [startText, endText] = base.split('-');
    const start = parseNumber(startText, range);
    const end = parseNumber(endText, range);

    if (start > end) {
      throw new Error('Cron expression range start must be before range end.');
    }

    return [start, end] as const;
  }

  const value = parseNumber(base, range);

  return [value, value] as const;
}

function parseNumber(
  value: string,
  range: {
    min: number;
    max: number;
  },
) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < range.min || parsed > range.max) {
    throw new Error(
      `Cron expression value must be an integer from ${range.min} to ${range.max}.`,
    );
  }

  return parsed;
}
