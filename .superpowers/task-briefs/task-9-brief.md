# Task 9: Data Validation & Error Handling

## Context

All features are implemented. This task hardens the app against edge cases: delete guards, global error boundary, and data validation.

**Working directory:** `d:/记账app/`

## Implementation

### Step 1: Add Error Boundary

Create `src/components/ErrorBoundary.tsx`:

```tsx
import { Component, type ReactNode } from "react";
import { Result, Button } from "antd";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Result
          status="error"
          title="应用出现错误"
          subTitle={this.state.error?.message}
          extra={
            <Button type="primary" onClick={() => window.location.reload()}>
              重新加载
            </Button>
          }
        />
      );
    }
    return this.props.children;
  }
}
```

### Step 2: Wire ErrorBoundary into App

In `src/main.tsx`, wrap `<App />` with `<ErrorBoundary>`:

```tsx
// Add import at top
import ErrorBoundary from "./components/ErrorBoundary";

// In render:
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

### Step 3: Review deleteCategory in src/db/categories.ts

Ensure `deleteCategory(id)` already:
1. Fetches child IDs
2. Checks ALL affected category IDs for expense references in a single query
3. Throws descriptive error with count if expenses exist
4. Deletes children before parent

If anything is missing from the current implementation, fix it.

### Step 4: Review expense amount validation in AddExpenseModal

Ensure the modal validates:
- Amount > 0 (added `min: 0.01` rule)
- Category is required
- Date is required
- Catch and display errors from DB operations (try/catch with message.error)

### Step 5: Delete old .gitkeep files

Remove any remaining `.gitkeep` files from `src/components/`, `src/pages/`, `src/stores/`, `src/lib/`, `src/db/`, `src/types/` (they're no longer needed now that these directories have real files).

### Step 6: Verify build

```bash
npm run build
```

### Step 7: Commit

```bash
git add .
git commit -m "fix: add error boundary, data validation, and cleanup"
```

## Report

Write to: `d:/记账app/.superpowers/task-briefs/task-9-report.md`
