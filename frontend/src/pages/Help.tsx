import { DashboardLayout } from '@/components/layout/DashboardLayout';

const Help = () => {
  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">Help &amp; Getting Started</h1>
          <p className="text-sm text-muted-foreground">
            Overview of how to use the CoC chain-of-custody system and what each main area does.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">1. Sign in &amp; user registration</h2>
          <p className="text-sm text-muted-foreground">
            Use the landing page to sign in with Internet Identity. Then go to Settings &rarr; User Profile to
            register your name and department so your principal is associated with a role in the system.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">2. Roles and access</h2>
          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
            <li><span className="font-medium text-foreground">Admin</span> &mdash; can approve users, assign roles, and manage all evidence.</li>
            <li><span className="font-medium text-foreground">Investigator</span> &mdash; can submit evidence and manage custody for items they hold.</li>
            <li><span className="font-medium text-foreground">Auditor</span> &mdash; can verify integrity and review data without changing custody.</li>
            <li><span className="font-medium text-foreground">Viewer</span> &mdash; can view authorised information but cannot change it.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">3. Submitting evidence</h2>
          <p className="text-sm text-muted-foreground">
            Use <span className="font-medium text-foreground">Submit Evidence</span> to upload files and capture detailed metadata
            such as case number, description, tags, collector details, device identifiers, storage location and seals.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">4. Custody and transfers</h2>
          <p className="text-sm text-muted-foreground">
            The current custodian (or an admin) can transfer custody to another principal. Incoming transfers appear
            on the Dashboard and Evidence pages. Recipients can accept or reject transfers, which updates the custody chain.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">5. Verification and audit</h2>
          <p className="text-sm text-muted-foreground">
            Use the Evidence or Verification views to run integrity checks on stored evidence. All important actions
            (submissions, transfers, updates) are recorded in the Audit Trail, which can be filtered and exported for review.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold">6. Need more help?</h2>
          <p className="text-sm text-muted-foreground">
            This page is a starting point. Operational procedures and legal guidelines should follow your organisation&apos;s
            policies. For technical issues with the app, contact your system administrator.
          </p>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default Help;
