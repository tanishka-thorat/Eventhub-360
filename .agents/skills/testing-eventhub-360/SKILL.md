---
name: testing-eventhub-360
description: Test the Eventhub-360 React frontend locally. Use when verifying UI changes, new pages, or component behavior.
---

# Testing Eventhub-360 Frontend

## Project Structure

- **Tech stack**: React 18 + Vite 5 + React Router v6
- **File layout**: All JSX files are at the repo root, but `App.jsx` imports from `./pages/`, `./components/`, and `../utils/` paths. This means:
  - Page components (Dashboard, EmployeeList, WeddingList, etc.) are imported as `./pages/X`
  - Shared components (Layout, ProtectedRoute, LeaveApplyForm) are imported as `./components/X`
  - Utilities (api.js) are imported as `../utils/api` (from within components/pages dirs)
- **No CI configured** — no automated checks run on PRs
- **No ESLint config** — eslint is a devDependency but no `.eslintrc` exists
- **Pre-existing issue**: `index.html` contains hardcoded build asset paths instead of the Vite dev entry point

## Local Dev Setup

1. **Install dependencies**: `npm install`

2. **Fix index.html for dev mode** (temporary, don't commit):
   Replace the hardcoded `<script>` and `<link>` tags in `index.html` with:
   ```html
   <script type="module" src="/main.jsx"></script>
   ```

3. **Create directory structure** (temporary, don't commit):
   The root-level files need to be accessible via `./pages/`, `./components/`, and `./utils/` paths. Copy files into proper subdirectories:
   ```bash
   mkdir -p pages components utils
   # Copy page files
   for f in Login Signup Dashboard EmployeeForm EmployeeList EmployeeProfile \
            LeaveApprovalDashboard AuditLogs NotificationsList AssetDashboard \
            AssetList AssetForm AssetDetails AssetAssign AssetReturn WeddingList; do
     cp "${f}.jsx" "pages/${f}.jsx"
   done
   # Copy component files
   for f in ProtectedRoute LeaveApplyForm Layout; do
     cp "${f}.jsx" "components/${f}.jsx"
   done
   # Copy utils
   cp api.js utils/api.js
   ```
   Note: Symlinks may not work because root-level files use `../utils/api` relative imports. Copies are more reliable.

4. **Start Vite dev server**: `npx vite --host 0.0.0.0 --port 5173`
   - If port 5173 is taken, Vite auto-selects the next available port
   - Backend API is proxied to `http://localhost:5001` (see `vite.config.js`)

## Auth Bypass

The app uses `ProtectedRoute` which checks `localStorage.getItem("token")`. To bypass login without a backend:

```javascript
localStorage.setItem('token', 'test');
localStorage.setItem('role', 'admin');
localStorage.setItem('user', JSON.stringify({name: 'Test Admin', role: 'admin'}));
window.location.href = '/dashboard'; // or any protected route
```

Run this in the browser console after navigating to the app.

## Design System

- Dark theme with CSS custom properties (--slate-900, --indigo-500, --emerald-500, etc.)
- Glass morphism effects with backdrop-filter blur
- Status badges use color-coded variants (amber=planning, emerald=confirmed, sky=in-progress, indigo=completed, rose=cancelled)
- Consistent pattern: stats grid → filter controls → sortable table → action buttons

## Testing Tips

- Pages that use sample data (like WeddingList) can be tested without a backend
- Pages that fetch from `/api/*` will show errors without the backend server (`server.js` on port 5001)
- Console warnings about React Router future flags are pre-existing and can be ignored
- The sidebar active state is determined by `location.pathname.startsWith("/path")`
- When testing new pages, verify: route works, sidebar link highlights, page title updates in nav bar

## Devin Secrets Needed

None — the app can be tested locally without any external credentials.
