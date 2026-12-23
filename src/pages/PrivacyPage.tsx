const PrivacyPage = () => {
  return (
    <main className="min-h-screen bg-background py-10 px-6">
      <article className="max-w-2xl mx-auto space-y-4 text-foreground">
        <h1 className="text-3xl font-bold">Privacy</h1>
        <p>
          This donation-goal app stores the streamer&apos;s goal, running total, and public UPI ID.
          The streamer signs in with email and password. After sign-in, synced Freecharge payment
          rows are stored in Supabase for that streamer only.
        </p>
        <p>
          Public overlay pages read an overlay token and show the goal, current total, and public
          UPI ID. They do not show payer names, transaction IDs, or individual payment rows.
        </p>
        <p>
          The Chrome extension sends payment rows only after the streamer signs in and starts a
          sync. Processors involved in this flow are the site host, Supabase, and the Freecharge
          page the streamer chooses to sync.
        </p>
      </article>
    </main>
  );
};

export default PrivacyPage;
