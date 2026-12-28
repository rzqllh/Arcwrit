import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { catalog, examples, findCatalogTemplate } from '../src/catalog';

const keys = ['brief', 'research', 'business', 'personas', 'prd', 'flow', 'design', 'experience', 'stories', 'screens', 'content', 'a11y', 'arch', 'db', 'api', 'stack', 'auth', 'integrations', 'state', 'adr', 'migration', 'security', 'privacy', 'nfr', 'plan', 'tasks', 'test', 'deploy', 'ops', 'risk', 'env', 'agents', 'readme', 'roadmap', 'change', 'spec', 'changelog', 'handoff', 'context', 'contrib', 'glossary'];
const coreKeys = ['brief', 'prd', 'flow', 'design', 'arch', 'db', 'plan', 'test', 'agents'];

describe('V3 catalog', () => {
  it('retains the complete ordered inventory and core subset', () => {
    expect(catalog.map((template) => template.key)).toEqual(keys);
    expect(catalog.filter((template) => template.core).map((template) => template.key)).toEqual(coreKeys);
    expect(new Set(catalog.map((template) => template.file.toLowerCase())).size).toBe(41);
    expect(Object.keys(examples)).toEqual(keys);
  });

  it('preserves all V3 catalog content verbatim', () => {
    const digest = createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
    expect(digest).toBe('70753c4df218c207a6f5af070a4f0116f4b9a42c613c8617520bed640ce21c6e');
  });

  it('retains question options, stable IDs, and examples for every template', () => {
    const ids = new Set<string>();
    for (const template of catalog) {
      expect(template.name.trim()).not.toBe('');
      expect(template.desc.trim()).not.toBe('');
      expect(template.group).toBeGreaterThanOrEqual(0);
      expect(template.group).toBeLessThanOrEqual(4);
      expect(template.qs).not.toHaveLength(0);
      expect(examples[template.key]).toHaveLength(template.qs.length);
      for (const [index, question] of template.qs.entries()) {
        expect(question.id).toBe(`${template.key}-${index + 1}`);
        expect(ids.has(question.id)).toBe(false);
        ids.add(question.id);
        expect(question.title.trim()).not.toBe('');
        expect(question.prompt.trim()).not.toBe('');
        expect(question.example.trim()).not.toBe('');
        expect(question.example).toBe(examples[template.key]?.[index]);
        expect(question.options.every((option) => option.trim().length > 0)).toBe(true);
      }
    }
    expect(findCatalogTemplate('prd')?.qs[2]?.options).toEqual(['One primary workflow', 'Several related workflows', 'Full platform']);
    expect(findCatalogTemplate('unknown')).toBeUndefined();
    expect(findCatalogTemplate('brief')?.qs[0]?.example).toBe('Client feedback arrives in too many channels; decisions get lost.');
  });
});
