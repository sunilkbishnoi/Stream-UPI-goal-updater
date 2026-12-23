const PrivacyPage = () => {
  return (
    <main className="min-h-screen bg-background py-8 px-6">
      <article className="max-w-2xl mx-auto flex flex-col gap-6 text-foreground">
        <header className="space-y-2">
          <p className="text-sm text-muted-foreground">
            <a href="/" className="underline hover:text-foreground">
              Back to dashboard
            </a>
          </p>
          <h1 className="text-3xl font-bold">Privacy notice</h1>
          <p className="text-muted-foreground">
            This notice describes the data this donation-goal app stores and where it goes.
            It is a factual description of the app, not a legal opinion.
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Browser storage</h2>
          <p>
            The dashboard stores the donation goal, current total, public UPI ID, manual
            donation history, processed transaction IDs, and sound volume in this browser
            under <code>localStorage</code>. Anyone using the same browser profile can read
            or change that local data. Clearing site data for this origin removes it.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Streamer sign-in</h2>
          <p>
            The streamer signs in with a Supabase Auth email and password. The Supabase
            client keeps that session in the browser. The dashboard is for that signed-in
            streamer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Freecharge extension</h2>
          <p>
            The browser extension runs on the streamer&apos;s Freecharge transaction history
            page. After the streamer signs in and starts a sync, the extension reads
            transaction ID, payer name, date, status, and amount from that page and sends
            those fields to this project&apos;s Supabase sync function.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Supabase</h2>
          <p>
            Synced donation rows are stored in Supabase for the signed-in streamer. The
            signed-in dashboard can show payer names, amounts, dates, statuses, and
            transaction IDs for that streamer&apos;s rows. Overlay pages read a public
            overlay record that contains only the goal, current total, and public UPI ID.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Public overlays</h2>
          <p>
            The <code>/qr</code> and <code>/top-donors</code> overlay pages are meant to
            stay usable without a dashboard login. They show aggregate goal information
            and the public UPI ID. They are not meant to show payer names, transaction
            IDs, or individual payment rows.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Fonts, sounds, and hosting</h2>
          <p>
            The Inter font and donation alert sounds are served from this site. The
            frontend is a static web app. Supabase stores synced donation rows and handles
            streamer sign-in. Freecharge is the payment site whose transaction page the
            extension reads.
          </p>
        </section>
      </article>
    </main>
  );
};

export default PrivacyPage;
