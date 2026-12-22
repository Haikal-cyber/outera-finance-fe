# OUTERA DESIGN IMPLEMENTATION RULES

## Design Authority

The approved Wonder design is the single source of truth for visual implementation.

The OUTERA design system is the source of truth for brand identity.

Ant Design is the component foundation.

Poppins is the mandatory typography.

## Visual Fidelity

All UI implementations must follow the approved Wonder design.

Do not arbitrarily change:
- Layout.
- Spacing.
- Typography.
- Colors.
- Icons.
- Component dimensions.
- Border radius.
- Shadows.
- Alignment.
- Responsive behavior.

Do not substitute visual assets without approval.

## Functional Integrity

Existing business logic must be preserved.

Never remove or disable:
- API integrations.
- Form validation.
- CRUD operations.
- Navigation.
- Authentication.
- Authorization.
- Search and filtering.
- Sorting and pagination.
- Existing business workflows.

Every interactive element must have a working action.

Never create decorative buttons that do nothing.

## Component Reuse

Reuse existing shared components.

Prefer Ant Design components where appropriate.

Avoid duplicate implementations.

Maintain a consistent global design system.

## Implementation Workflow

Before implementation:
1. Inspect the existing component.
2. Inspect its Wonder reference.
3. Understand its existing functionality.
4. Identify dependencies.
5. Plan modifications.

After implementation:
1. Run TypeScript checks.
2. Run lint.
3. Run build.
4. Test interactions.
5. Capture screenshots.
6. Compare against Wonder.
7. Fix visual mismatches.
8. Run regression tests.

## Completion Criteria

A task is not complete merely because the page renders.

It is complete only when:
- Visual fidelity has been validated.
- Existing functionality works.
- No critical regression exists.
- Technical validation passes.
- Implementation report is updated.