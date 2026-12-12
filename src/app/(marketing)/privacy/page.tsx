import type { Metadata } from 'next'
import { LegalPage } from '@/components/Marketing/LegalPage'

export const metadata: Metadata = {
  title: 'Privacy (draft)',
  description: 'How Throughline handles your information — a plain-language draft.',
  robots: { index: false },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="December 2026">
      <section>
        <h2>The short version</h2>
        <p>
          We collect what we need to run Throughline for you — your account details and the work you put into it —
          and nothing more. We don’t sell your information, and we don’t use advertising trackers.
        </p>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details.</strong> When you sign in, we receive your name and email address (and an avatar, if your sign-in provider shares one).</li>
          <li><strong>Your work.</strong> Projects, stickies, connections, and the change history Throughline keeps so it can flag what a change affects.</li>
          <li><strong>Basic technical logs.</strong> Things like request times, errors, and browser type, which our hosting providers record so we can keep the service running and secure.</li>
        </ul>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To sign you in and show you your projects.</li>
          <li>To store, sync, and back up your work.</li>
          <li>To fix bugs and keep the service secure.</li>
          <li>To contact you about your account or important changes to the service.</li>
        </ul>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use a cookie to keep you signed in. That’s it — no advertising or cross-site tracking cookies.
        </p>
      </section>

      <section>
        <h2>Who else sees it</h2>
        <p>
          Your data is stored with the hosting and database providers that run Throughline, and with the sign-in
          provider you choose. They process it on our behalf. We don’t share it with anyone else unless the law
          requires us to.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          You can delete projects at any time from inside the app. To export your data or delete your account
          entirely, contact us and we’ll take care of it.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>Questions about privacy? Email <strong>[contact address to be added]</strong>.</p>
      </section>
    </LegalPage>
  )
}
