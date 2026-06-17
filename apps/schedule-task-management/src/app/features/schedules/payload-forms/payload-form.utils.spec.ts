import { FormControl } from '@angular/forms';

import {
  emailListValidator,
  jsonObjectValidator,
  pathListValidator,
  readJsonObject,
  splitList,
  trimmedLengthValidator,
} from './payload-form.utils';

describe('payload form validators', () => {
  it('validates trimmed string length boundaries', () => {
    const validator = trimmedLengthValidator(2, 5);

    expect(validator(new FormControl(' ab '))).toBeNull();
    expect(validator(new FormControl(' a '))).toEqual({
      trimmedLength: { min: 2, max: 5 },
    });
    expect(validator(new FormControl('abcdef'))).toEqual({
      trimmedLength: { min: 2, max: 5 },
    });
  });

  it('splits comma and newline separated lists while dropping blanks', () => {
    expect(splitList(' /a.txt, /b.txt\n\n /c.txt ')).toEqual([
      '/a.txt',
      '/b.txt',
      '/c.txt',
    ]);
  });

  it('requires at least one file path', () => {
    const validator = pathListValidator();

    expect(validator(new FormControl('/tmp/a.csv'))).toBeNull();
    expect(validator(new FormControl(' , \n '))).toEqual({ pathList: true });
  });

  it('requires a non-empty list of valid email addresses', () => {
    const validator = emailListValidator();

    expect(
      validator(new FormControl('ops@example.com, dev@example.com')),
    ).toBeNull();
    expect(validator(new FormControl('ops@example.com, nope'))).toEqual({
      emailList: true,
    });
    expect(validator(new FormControl(''))).toEqual({ emailList: true });
  });

  it('accepts JSON objects and rejects arrays or invalid JSON', () => {
    const validator = jsonObjectValidator();

    expect(validator(new FormControl('{"name":"Ada"}'))).toBeNull();
    expect(validator(new FormControl('[1,2,3]'))).toEqual({
      jsonObject: true,
    });
    expect(validator(new FormControl('{'))).toEqual({ jsonObject: true });
  });

  it('reads JSON objects with an empty object fallback', () => {
    expect(readJsonObject('{"count":2}')).toEqual({ count: 2 });
    expect(readJsonObject('[1,2]')).toEqual({});
    expect(readJsonObject('not-json')).toEqual({});
  });
});
