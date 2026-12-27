# Frontend development

## Frontend and UI Development

### Design System

- Use shadcn/ui components whenever available.
- Use Tailwind CSS for styling and layout.
- Use Lucide React for icons.
- Use semantic theme tokens instead of hardcoded colors.
- Reuse existing components before creating new ones.
- Do not introduce another UI component library.

### Implementation

- Use TypeScript with strict typing.
- Build responsive, mobile-friendly layouts.
- Support light and dark themes.
- Include loading, empty, error and success states.
- Use accessible labels and semantic HTML.
- Maintain consistent spacing and typography.

### Agent Tools

- Use shadcn MCP to discover existing components when available.
- Use the shadcn CLI to install missing components.
- Use TanStack Router Devtools to inspect route matches and React Query Devtools to inspect cached queries and refetches in development.
- Verify UI changes with Playwright MCP in Chromium. Use the installed `playwright-cli` if MCP is unavailable.
- Open `http://frontend:5173` from the dev container. Docker Compose starts the services automatically. Use `http://localhost:5173` from the host browser.
- Inspect browser console errors and failed requests.
- Validate desktop, tablet and mobile layouts.

### Completion Criteria

- No TypeScript errors.
- No browser console errors.
- Relevant tests pass.
- Keyboard navigation works.
- Responsive layouts are verified.
- Existing design patterns are preserved.

## TanStack Query Conventions

- Keep query and mutation hooks in the frontend hooks directory.
- Use stable, descriptive query keys.
- Reuse the configured QueryClient.
- Invalidate affected queries after successful mutations.
- Handle loading, error, empty, and success states.
- Do not duplicate server state in unnecessary React state.
- Follow existing retry, caching, and refetching conventions.

## shadcn Registry Compatibility

- The frontend uses the base-nova style with Base UI.
- Treat apps/frontend/components.json as the source of truth.
- Use shadcn MCP for component discovery and registry searches.
- MCP dependency metadata may describe Radix UI variants
  instead of the configured Base UI style.
- Verify style-specific registry manifests before installation.
- Do not introduce Radix UI primitives into Base UI components.
- Use the project-local shadcn CLI from apps/frontend.
- Review generated components and dependency changes.
