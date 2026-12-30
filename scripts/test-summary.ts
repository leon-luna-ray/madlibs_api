import { appendFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import type { Reporter, TestModule } from 'vitest/node';

const icons = { passed: '✅', failed: '❌', skipped: '⏭️', pending: '⏭️' };

const escape = (text: string) =>
  stripVTControlCharacters(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/[\\`*_[\]|~]/g, '\\$&')
    .replace(/\s+/g, ' ');

/** Lists every test on the GitHub Actions summary page. Vitest's own summary only has totals. */
export class TestSummary implements Reporter {
  constructor(private path: string) {}

  onTestRunEnd(modules: readonly TestModule[], errors: readonly { message: string }[]) {
    const total = { passed: 0, failed: 0, skipped: 0 };

    const files = [...modules]
      .sort((a, b) => a.relativeModuleId.localeCompare(b.relativeModuleId))
      .map((file) => {
        const count = { passed: 0, failed: 0, skipped: 0 };
        const groups = new Map<string, string[]>();

        for (const test of file.children.allTests()) {
          const { state, errors: problems } = test.result();
          count[state === 'pending' ? 'skipped' : state]++;
          const group = test.parent.type === 'suite' ? test.parent.fullName : '';
          const lines = groups.get(group) ?? [];
          lines.push(`- ${icons[state]} ${escape(test.name)}`);
          for (const problem of problems ?? []) lines.push(`  - ${escape(problem.message)}`);
          groups.set(group, lines);
        }

        for (const key of ['passed', 'failed', 'skipped'] as const) total[key] += count[key];
        const problems = file.errors().map((error) => `- ❌ ${escape(error.message)}`);
        const failed = count.failed > 0 || problems.length > 0;
        const lists = [...groups].map(([name, lines]) => (name ? `**${escape(name)}**\n\n` : '') + lines.join('\n'));
        return [
          `<details open><summary>${failed ? '❌' : '✅'} <b>${file.relativeModuleId}</b>: ${totals(count)}</summary>`,
          ...(problems.length ? [problems.join('\n')] : []),
          ...lists,
          '</details>',
        ].join('\n\n');
      });

    const other = errors.map((error) => `- ❌ ${escape(error.message)}`);
    const parts = ['## Tests', `**${totals(total)}** in ${modules.length} files`, ...other, ...files];
    appendFileSync(this.path, `${parts.join('\n\n')}\n`);
  }
}

function totals(count: { passed: number; failed: number; skipped: number }) {
  const parts = [`${count.passed} passed`];
  if (count.failed) parts.push(`${count.failed} failed`);
  if (count.skipped) parts.push(`${count.skipped} skipped`);
  return parts.join(', ');
}
