import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", "dalaman/**", "state/**", "playwright-report/**", "test-results/**", "next-env.d.ts",
      // Film render work folders (ignored by git): vendored minified scripts and frames, not source.
      "video/work/**", "video/out/**", "video/.hyperframes/**"],
  },
];

export default config;
