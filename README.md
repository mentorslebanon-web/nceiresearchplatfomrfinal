# OpenJobs v3.1 — Verified Employer Index & Private Application Studio

This is a data-integrity-first transformation of the supplied v2 platform. The original uploaded ZIP is unchanged. The deployed experience is now job-first: verified source search, private guided candidate onboarding and application preparation, a separate authenticated community workspace, and an administrator operations/curation desk.

## Start locally
Node.js 24+, npm and an internet connection for public employer boards.

```sh
npm ci --ignore-scripts
cp .env.example .env
# Set a secure SESSION_SECRET (32+ characters), ADMIN_PASSCODE and writable DATA_DIR.
npm run dev
```

Navigate to http://localhost:3000. Public search and private Application Studio need no account. Optional community sign-in stores community records on the server. Admin login is in the footer. Configure the passcode via the server environment. The admin desk shows live source health, verified curation, actual native accounts and a link to existing community moderation and audit views.

```sh
npm run lint
npm run build
npm test
npm start
```

See [deployment](docs/DEPLOYMENT.md), [integrity and workflow assessment](docs/DATA-INTEGRITY-AND-WORKFLOWS.md), and [reference feature comparison](docs/CAREER-OPS-FEATURE-ASSESSMENT.md).

No static job data is bundled for display. Automated tests contain clearly isolated synthetic fixtures only. No generative AI service creates a job, compensation, visa status, applicant count, contact, or outcome. There is no automatic external application submission or message delivery. Local application outputs are templates and verbatim evidence, not fully generative CV rewrites.


See [UI & UX release notes](docs/UI-UX-RELEASE.md) for the refreshed design system, staged candidate workflow, admin screens and browser verification scope.
