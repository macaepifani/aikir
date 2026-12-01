import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  { ignores: ["node_modules", "dist", ".vinext", ".cloudflare", ".next"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-explicit-any": "error",
      // Capas: los componentes no importan repositorios ni integraciones.
      "no-restricted-imports": ["error", { patterns: [] }],
    },
  },
  {
    files: ["src/components/**", "src/app/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/repositories/*", "@/integrations/*"] }],
    },
  },
);
