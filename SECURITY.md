# Security policy

## Scope

NestForge accepts natural language and returns AI generated source code. Generated code is untrusted. Static validation and the optional AI review are advisory and do not guarantee safe or runnable software.

NestForge does not automatically execute generated code or install generated dependencies. Review output before adding it to a project.

## Reporting

Do not disclose API keys or exploit details in a public issue. Contact the repository maintainer privately with a description, impact, reproduction, and affected version. Rotate any credential that may have appeared in logs or a report.

## Deployment guidance

Set `NESTFORGE_API_KEY` in production, use HTTPS, keep the API behind authentication and rate limits, restrict CORS, and use a production database configuration with migrations rather than schema synchronization. Do not expose Anthropic credentials to the frontend or generated files.
