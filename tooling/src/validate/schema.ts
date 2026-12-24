/**
 * Validates frontmatter against schemas/page.schema.json and names each failure with its code from
 * docs/02-content/03-frontmatter-spec.md. Used by the CLI and by Astro's content layer, so there is
 * one implementation of the contract.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

export interface SchemaIssue {
  code: string;
  path: (string | number)[];
  message: string;
}

const PUBLISHED_FIELDS = ['last_verified', 'verified_against', 'verified_by'];
const compiled = new Map<string, ValidateFunction>();

function validator(root: string): ValidateFunction {
  let validate = compiled.get(root);
  if (!validate) {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats.default(ajv);
    validate = ajv.compile(JSON.parse(readFileSync(join(root, 'schemas/page.schema.json'), 'utf8')));
    compiled.set(root, validate);
  }
  return validate;
}

export function checkSchema(root: string, data: unknown): SchemaIssue[] {
  const validate = validator(root);
  if (validate(data)) return [];
  const errors = (validate.errors ?? []).filter(
    // "if" only repeats what the failing "then" already says. An "anyOf" here is always
    // "this type, or null", and its first branch reports the useful half.
    (e) => e.keyword !== 'if' && e.keyword !== 'anyOf' && !(e.keyword === 'type' && e.params.type === 'null'),
  );
  const issues = errors.map((error) => describe(error, data as Record<string, unknown>));
  return issues.filter(
    (issue, i) =>
      issues.findIndex((o) => o.message === issue.message && o.path.join() === issue.path.join()) === i,
  );
}

function describe(error: ErrorObject, data: Record<string, unknown>): SchemaIssue {
  const missing = error.keyword === 'required' ? String(error.params.missingProperty) : undefined;
  const path = error.instancePath
    .split('/')
    .slice(1)
    .map((part) => (/^\d+$/.test(part) ? Number(part) : part.replace(/~1/g, '/').replace(/~0/g, '~')));
  const field = [...path, ...(missing ? [missing] : [])].join('.') || 'frontmatter';
  const top = String(path[0] ?? missing ?? '');

  let message: string;
  if (missing) message = `${field} is required`;
  else if (error.keyword === 'additionalProperties') {
    message = `${field}: unknown field "${error.params.additionalProperty}"`;
  } else if (error.keyword === 'enum') {
    message = `${field} must be one of: ${error.params.allowedValues.join(', ')}`;
  } else message = `${field} ${error.message}`;

  let code = 'SCHEMA';
  if (PUBLISHED_FIELDS.includes(top) && data?.status === 'published') {
    code = 'FM002';
    message += ' when status is published';
  } else if (missing === 'superseded_by') {
    code = 'FM014';
    message += ' when status is deprecated-page';
  } else if (top === 'sources' && field.endsWith('pinned_ref')) code = 'FM004';
  else if (top === 'compat' && missing === 'notes') {
    code = 'CV004';
    message += ' when partial is true';
  } else if (missing || (top === 'misconceptions' && error.keyword === 'minItems')) code = 'FM001';
  else if (top === 'summary') code = 'FM015';
  else if (top === 'id') code = 'FM010';
  else if (top === 'topic') code = 'FM006';
  else if (top === 'tags') code = 'FM005';
  return { code, path, message };
}
