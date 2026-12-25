# Changelog

## Unreleased

### Security and reliability

* Validate AI supplied file paths before disk or archive output.
* Refuse to overwrite existing generated files.
* Require API keys in the `X-API-Key` header and compare them safely.
* Add bounded Anthropic timeouts and transient retries.
* Preserve unresolved generated relative imports as validation errors.
* Make zip mode return a base64 archive in the generation response.
* Add an agent usage guide and initial architecture assessment.
