import * as rruleNamespace from 'rrule';

type RRuleLibrary = typeof rruleNamespace;

// Node loads the CommonJS build, which has only a default export; Vite loads the ES build, which has only named ones.
// Reflect.get reads the default without a static reference that the bundler would report as missing.
const commonJsDefault: RRuleLibrary | undefined = Reflect.get(rruleNamespace, 'default');
const rruleLibrary: RRuleLibrary = commonJsDefault ?? rruleNamespace;

export const { RRule } = rruleLibrary;
