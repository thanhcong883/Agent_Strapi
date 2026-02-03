---
description: Review a Strapi Project for structure, plugins, and security.
---

# 🤖 Agent Workflow: Review Strapi Project

This workflow performs a comprehensive review of a Strapi project, checking its structure, plugins, security configuration, and code quality.

## Step 1: Project Discovery & Validation
// turbo
1. Read `package.json` to identify the Strapi version and dependencies.
2. Read `.env.example` to understand required environment variables.
3. Check if this is a Strapi v4 or v5 project.
4. Create a file `project_summary.json` with the findings.

## Step 2: Structure Verification
1. Verify the existence of standard Strapi v5 directories:
   - `src/api`
   - `src/admin`
   - `src/plugins`
   - `src/extensions`
   - `src/middlewares`
   - `config`
   - `public`
   - `database`
2. List the contents of `src/api` to see available Content Types.
3. Create `structure_report.json` noting any missing standard directories or unexpected structures.

## Step 3: Plugin Analysis
1. List all dependencies in `package.json` starting with `@strapi/plugin-` or `strapi-plugin-`.
2. check `config/plugins.js` (or `config/plugins.ts`) to see active configurations.
3. Create `plugins_report.json` classifying them into Official, Third-Party, and Custom.

## Step 4: Security Audit
1. Check `.env.example` to ensure no actual secrets are committed (look for values that look like real keys, or generic placeholders).
2. Read `src/index.js` (or `src/index.ts`) and `config/middlewares.js` to parse permissions and security settings where visible.
3. **CRITICAL**: Search for hardcoded secrets in `src/` using `grep_search`.
   - Pattern: `(api_key|token|secret|password)['"]?\s*[:=]\s*['"][^'"]{5,}['"]`
4. Create `security_report.json`.

## Step 5: Content Type Review
1. For each folder in `src/api`, read `schema.json` files to understand the data model.
2. Check for sensitive fields being exposed by default if visible in controllers.
3. Create `content_types_report.json`.

## Step 6: Custom Code Quality
1. If `src/api` has custom controllers/services, pick a sample (up to 3 files) to `view_file`.
2. specific check: Look for `strapi.db.query` or raw SQL usage which might be SQL injection risks if not handled correctly.
3. Create `code_quality_report.json`.

## Step 7: Test Coverage Check
// turbo
1. Check for `jest.config.js` or `vitest.config.ts`.
2. Check if `tests/` or `__tests__/` directory exists.
3. Run `npm test -- --coverage` if a test script exists (ASK USER before running if unsure, or skip if no script).
   - *SafeToAutoRun logic*: Only run if `test` script is present in `package.json`.
4. Create `test_coverage_report.json`.

## Step 8: Final Report Generation
1. Aggregate all findings into a Markdown report `review_report.md`.
2. Include a "Recommendations" section based on findings (e.g., "Upgrade to latest v5", "Add tests", "Remove hardcoded secret").
3. **Notify User**: Present the final report.
