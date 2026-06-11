Document the architecture for the project before we get started.

- Typescript project,
- vite as the bundler,
- tslint,
- prettier,
- raw node on the backend
- socket.io on the client and server
- canvas on the client using pixi.js.
- vitest for testing our code
- ESM modules

Then add cursor rules

- before each commit we should run tslint, prettier, and ensure there are no errors
- You will add a log of our conversation to LLM_LOG.md and update it anytime we converse
- Typescript - NEVER use any, avoid God objects, keep types as small as possible while still modeling the domain correctly
- Architecture: use SOLID principles when designing classes
- Simplicity, Readability, Maintainability are the first priority unless directed otherwise
- make the minimum changes possible to achieve the requested feature

Code Style

- DO NOT add obvious inline comments
