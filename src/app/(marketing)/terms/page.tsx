import type { Metadata } from 'next'
import { LegalPage } from '@/components/Marketing/LegalPage'

export const metadata: Metadata = {
  title: 'Terms (draft)',
  description: 'The terms for using Throughline — a plain-language draft.',
  robots: { index: false },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="December 2026">
      <section>
        <h2>Using Throughline</h2>
        <p>
          By creating an account or using Throughline, you agree to these terms. If you’re using it on behalf of a
          team or company, you’re agreeing for them too.
        </p>
      </section>

      <section>
        <h2>Your content is yours</h2>
        <p>
          Everything you put into Throughline — projects, stickies, connections — belongs to you. You give us
          permission to store and process it only so we can run the service for you.
        </p>
      </section>

      <section>
        <h2>Fair use</h2>
        <ul>
          <li>Don’t use Throughline for anything illegal, or to store content you don’t have the right to use.</li>
          <li>Don’t try to break, overload, or get around the security of the service.</li>
          <li>Keep your sign-in secure; you’re responsible for activity on your account.</li>
        </ul>
      </section>

      <section>
        <h2>An early product</h2>
        <p>
          Throughline is young and changing quickly. We work hard to keep it running and your work safe, but the
          service is provided “as is”, without guarantees of availability, and features may change or be removed.
          Keep your own copies of anything critical — you can export a project as JSON at any time.
        </p>
      </section>

      <section>
        <h2>Ending things</h2>
        <p>
          You can stop using Throughline whenever you like. We may suspend accounts that break these terms. If we
          ever shut the service down, we’ll give reasonable notice so you can export your work.
        </p>
      </section>

      <section>
        <h2>Liability</h2>
        <p>
          To the extent the law allows, we aren’t liable for indirect or consequential losses arising from your use
          of Throughline.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We’ll update this page if these terms change, and tell you about significant changes. Questions? Email{' '}
          <strong>[contact address to be added]</strong>.
        </p>
      </section>
    </LegalPage>
  )
}
