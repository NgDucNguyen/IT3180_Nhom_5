import tseslint from "typescript-eslint";

export default [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "prisma/**",
      "public/**",
      "docs/**",
      ".agents/**",
      ".specify/**",
      "coverage/**",
      "next-env.d.ts",
      "eslint.config.mjs",
      "postcss.config.mjs",
      "tests/**/*.mjs",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx}", "tests/**/*.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      "@typescript-eslint": tseslint.plugin,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-ignore": true,
          "ts-nocheck": true,
        },
      ],
      "no-debugger": "error",
      "no-eval": "error",
      "no-var": "error",
      "prefer-const": "warn",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Cấm dùng dangerouslySetInnerHTML (AGENTS.md).",
        },
        {
          selector: "NewExpression[callee.name='PrismaClient']",
          message: "Cấm new PrismaClient() ngoài src/lib/prisma.ts (AGENTS.md).",
        },
        {
          selector: "MemberExpression[property.name=/^\\$(query|execute)Raw(Unsafe)?$/]",
          message: "Cấm $queryRaw/$executeRaw ngoài src/lib/prisma.ts (AGENTS.md).",
        },
      ],
    },
  },
  {
    files: ["src/lib/prisma.ts"],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
];
