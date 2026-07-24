# Task 1: Project Scaffolding

## Context

This is the first task for building a cross-platform expense tracking app called "记账app". The project directory is `d:\记账app\`. It currently contains only `claude.md` and `docs/` folder. You need to scaffold a Tauri 2 + React + TypeScript project here.

## Requirements (from the plan)

1. Initialize a Tauri 2.x project with React + TypeScript template
2. Install frontend dependencies: antd, @ant-design/icons, recharts, zustand, react-router-dom, dayjs, @tauri-apps/plugin-sql
3. Install dev dependencies: @types/node
4. Add SQL plugin to Rust backend (Cargo.toml)
5. Configure Tauri SQL plugin permission in capabilities
6. Set up vite path aliases (@/ -> src/)
7. Create source directory structure: components/, pages/, stores/, lib/, db/, types/
8. Create placeholder files for the directory structure to be recognized by git

## Implementation Steps

### Step 1: Scaffold Tauri project

Since `d:\记账app\` already has some files, create the project in a temp directory first:

```bash
cd /d/
mkdir -p tauri-scaffold-temp
cd /d/tauri-scaffold-temp
npm create tauri-app@latest jizhang-app -- --template react-ts --manager pnpm
```

If the command is interactive, answer:
- App name: jizhang-app
- Choose template: React + TypeScript (Vite)
- Package manager: pnpm

Then move generated files into the real project directory:

```bash
# Move everything from the generated project into our project dir
cd /d/tauri-scaffold-temp/jizhang-app
# Copy all files except hidden ones (like .git)
cp -r * d:/记账app/
cp -r src-tauri d:/记账app/
cp tsconfig*.json d:/记账app/
cp vite.config.ts d:/记账app/
cp index.html d:/记账app/
cp package.json d:/记账app/
cp pnpm-lock.yaml d:/记账app/ 2>/dev/null || true

# Clean up temp directory
rm -rf /d/tauri-scaffold-temp

# Go to project directory
cd d:/记账app
```

### Step 2: Install all dependencies

```bash
cd d:/记账app
pnpm install
pnpm add antd @ant-design/icons recharts zustand react-router-dom dayjs
pnpm add @tauri-apps/plugin-sql @tauri-apps/plugin-dialog @tauri-apps/plugin-fs
pnpm add -D @types/node
```

### Step 3: Add SQL plugin to Cargo.toml

Read `src-tauri/Cargo.toml`, find `[dependencies]`, and add:

```toml
tauri-plugin-sql = { version = "2", features = ["sqlite"] }
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
```

### Step 4: Register plugins in lib.rs

Read `src-tauri/src/lib.rs` (or `src-tauri/src/main.rs` depending on the scaffold version) and update to register plugins:

```rust
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### Step 5: Configure permissions

Create `src-tauri/capabilities/default.json`:

```json
{
  "identifier": "default",
  "description": "Default capability",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "sql:default",
    "sql:allow-load",
    "sql:allow-execute",
    "sql:allow-select",
    "dialog:default",
    "dialog:allow-save",
    "fs:default"
  ]
}
```

### Step 6: Configure Tauri window

Read `src-tauri/tauri.conf.json` and set:

```json
{
  "app": {
    "windows": [
      {
        "title": "记账app",
        "width": 1000,
        "height": 700,
        "minWidth": 800,
        "minHeight": 600,
        "resizable": true
      }
    ]
  }
}
```

### Step 7: Set up vite path alias

Read and update `vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig(async () => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? { protocol: "ws", host, port: 1421 }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
```

Update `tsconfig.json` to add path aliases:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### Step 8: Create source directory structure

```bash
cd d:/记账app
mkdir -p src/components src/pages src/stores src/lib src/db src/types
```

### Step 9: Initialize git repo and commit

```bash
cd d:/记账app
git init
git add .
git commit -m "chore: scaffold Tauri + React + TypeScript project"
```

## Verification

- `pnpm tauri dev` should build and start the dev server without errors
- The directory structure should include all subdirectories under src/
- All dependencies should be in package.json
- `@` path alias should work in TypeScript

## Output

Write your report to: `d:/记账app/.superpowers/task-briefs/task-1-report.md`

Report format:
- Status: DONE / DONE_WITH_CONCERNS / NEEDS_CONTEXT / BLOCKED
- Commits made: git log --oneline of changes
- Test results: pnpm tauri build output summary
- Concerns: any issues or questions
