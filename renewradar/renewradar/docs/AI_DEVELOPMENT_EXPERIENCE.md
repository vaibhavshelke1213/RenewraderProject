# AI-Assisted Development Experience

## Disclosure

The developer confirmed using the **Code0 VS Code Extension** during RenewRadar work and asked to include all known Code0 work: the Docker local deployment, the prior MERN hardening/review work, and this documentation project.

Code0 and GitHub Copilot are distinct products. This document attributes only the confirmed work items to Code0. It does not claim that GitHub Copilot independently performed these tasks. The exact original prompts and personal reflections were not recorded in the available project artifacts; prompt wording and personal learning claims below are clearly marked for the developer to personalize before submission.

## Activity 1 — MERN review and hardening

- **Original problem:** The approved work item covered a comprehensive MERN code review, bug fixes, security hardening, tests, refactoring, CI, and documentation while preserving existing behavior.
- **Prompt provided to Code0:** TODO — replace with the exact prompt if available. The approved work-item goal is the verifiable scope, not a verbatim prompt.
- **AI-generated suggestion:** The existing project artifacts record work on API validation and ownership, authentication, browser request lifecycle, date arithmetic, tests, startup/shutdown, linting, and CI. The implementation and current tests should be reviewed directly before describing any specific suggestion as AI-generated.
- **Manual modifications:** TODO — document which suggestions you accepted, changed, or rejected and why.
- **Validation and testing:** The existing `docs/issue-resolution-report.md`, `docs/testing-report.md`, and this task's fresh verification results are the evidence sources. Record the exact current commands and outcomes in `TESTING_REPORT.md`; do not quote older counts as current results.
- **Final outcome:** The work item and project reports document implementation and test coverage; current checks are being rerun for this assessment. Remote CI status is not confirmed.
- **Knowledge gained:** TODO — add your own explanation of a concrete engineering idea you learned and can explain independently.

## Activity 2 — Local Docker Compose deployment

- **Original problem:** Run RenewRadar locally in a browser using Docker while MongoDB was already running separately and host port 27017 conflicted.
- **Prompt provided to Code0:** TODO — add the exact prompt if retained; the confirmed request was to deploy the project using Docker.
- **AI-generated suggestion:** Use the project's Compose stack, which includes its own MongoDB service and exposes the client on host port 8080. The external MongoDB container was not needed for this Compose deployment.
- **Manual modifications:** TODO — specify whether you changed `.env`, `APP_PORT`, or other deployment settings yourself. Never include secret values.
- **Validation and testing:** The completed deployment work item recorded successful `docker compose config`, `docker compose up --build -d`, and `docker compose ps`; the client, server, and MongoDB were reported healthy, with client port 8080 published.
- **Final outcome:** The local application was deployed at `http://localhost:8080`. The separate MongoDB instance on host port 27018 was not the database used by the Compose stack.
- **Knowledge gained:** TODO — add what you learned about Compose service networking, health checks, ports, or persistent volumes in your own words.

## Activity 3 — Hiring-assessment documentation

- **Original problem:** Prepare professional company-submission documentation strictly from the existing code, including architecture, schemas, API examples, setup, Docker, tests, security, and interview preparation.
- **Prompt provided to Code0:** The recorded request asked for full implementation analysis and a root README plus nine detailed documents. TODO — add the exact original wording if you need a verbatim prompt transcript.
- **AI-generated suggestion:** Produce separate overview, architecture, API, database, installation, Docker, testing, AI experience, and interview documents, with implementation evidence and placeholders for unknown facts.
- **Manual modifications:** TODO — describe your review of API examples, correction of inaccuracies, additions to interview answers, and changes you made after reading the generated documentation.
- **Validation and testing:** Source files were inspected for routes, schema, environment, Compose, and tests. The final test/lint/build and Compose checks are recorded in `TESTING_REPORT.md`.
- **Final outcome:** This documentation set is being prepared; do not describe it as final until the checks and your review are complete.
- **Knowledge gained:** TODO — add what you learned about documenting existing behavior without claiming unimplemented features or unsupported test results.

## Separate note on GitHub Copilot

This document records user-confirmed use of Code0. It does not infer a separate GitHub Copilot workflow from Code0's underlying capabilities or the editor environment. TODO — if you used GitHub Copilot separately, describe the specific task and how you reviewed its output; otherwise leave it unclaimed.

## Submission checklist

- Replace all TODO fields with accurate first-person details, or explicitly leave them as unknown if the assessment permits.
- Do not invent exact prompts, manual edits, or learning outcomes.
- Verify that the described final outcomes match the actual current branch and fresh tests.
- Never include secrets, private credentials, or personal account data.
