import rulesJson from "@config/rules.json";

/** The shape of config/rules.json. The engine receives it as an argument so tests and tools can pass their own. */
export type Rules = typeof rulesJson;

export const defaultRules: Rules = rulesJson;
