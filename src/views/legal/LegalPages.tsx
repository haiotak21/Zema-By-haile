// Terms of Service, Privacy Policy and Copyright (policy + takedown form).
// DRAFTS written for Zema's real features — have an Ethiopian lawyer review them before launch.
// Company details live in src/config/legal.ts.
import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { LEGAL } from '../../config/legal';
import { useAuth } from '../../context/AuthContext';

type LegalTab = 'terms' | 'privacy' | 'copyright';

const Page: React.FC<{ title: string; current: LegalTab; onNavigate: (tab: string) => void; children: React.ReactNode }> = ({
  title,
  current,
  onNavigate,
  children,
}) => {
  const { user } = useAuth();
  useEffect(() => {
    document.title = `${title} · Zema`;
    window.scrollTo(0, 0);
  }, [title]);
  const links: [LegalTab, string][] = [
    ['terms', 'Terms of Service'],
    ['privacy', 'Privacy Policy'],
    ['copyright', 'Copyright'],
  ];
  return (
    <div className="min-h-screen bg-[#131315] text-[#e5e1e4] font-sans">
      <header className="border-b border-white/10 sticky top-0 bg-[#131315]/95 backdrop-blur z-10">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button type="button" onClick={() => onNavigate(user ? 'home' : 'landing')} className="text-xl font-extrabold text-[#00ddfa] cursor-pointer">
            Zema · ዜማ
          </button>
          <nav className="flex gap-1 text-sm" aria-label="Legal pages">
            {links.map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                aria-current={current === tab ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-full cursor-pointer ${current === tab ? 'bg-[#00ddfa] text-[#001f25] font-bold' : 'text-[#bac9cd] hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-extrabold text-white tracking-tight">{title}</h1>
        <p className="text-sm text-[#859397] mt-2">Last updated: {LEGAL.lastUpdated}</p>
        <div className="legal-prose mt-10 space-y-8 text-[15px] leading-7 text-[#d4d0d3]">{children}</div>
      </main>
      <footer className="border-t border-white/10 py-8 text-center text-xs text-[#859397]">
        © {new Date().getFullYear()} {LEGAL.companyName} · {LEGAL.address}
      </footer>
    </div>
  );
};

const H: React.FC<{ children: React.ReactNode }> = ({ children }) => <h2 className="text-xl font-bold text-white mb-3">{children}</h2>;
const Ul: React.FC<{ children: React.ReactNode }> = ({ children }) => <ul className="list-disc pl-6 space-y-1.5">{children}</ul>;
const Mail: React.FC<{ to: string }> = ({ to }) => (
  <a href={`mailto:${to}`} className="text-[#00ddfa] hover:underline">
    {to}
  </a>
);

// ---------------------------------------------------------------------------- Terms

export const TermsPage: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => (
  <Page title="Terms of Service" current="terms" onNavigate={onNavigate}>
    <section>
      <p>
        These terms are an agreement between you and {LEGAL.companyName} ("Zema", "we", "us"), which runs the Zema music
        service. By creating an account or using Zema you accept them. If you don't agree, please don't use Zema.
      </p>
    </section>
    <section>
      <H>1. Who can use Zema</H>
      <Ul>
        <li>You must be at least {LEGAL.minimumAge} years old. If you are under 18, a parent or guardian must agree to these terms for you.</li>
        <li>Give true information when you sign up, keep your password private, and tell us if you think someone else is using your account.</li>
        <li>One person per account. You are responsible for what happens under your account.</li>
      </Ul>
    </section>
    <section>
      <H>2. Listening</H>
      <p>
        We give you a personal, non-transferable right to stream the music on Zema for your own, non-commercial use. You may
        also save songs for offline listening with the Download button in Zema: those copies are for playing inside Zema on that
        device only. Apart from that, you may not copy, record,
        rebroadcast, sell, or play the music in a business (for example a café, shop, hotel or event) unless the rights
        holders allow it. The music belongs to the artists and rights holders, not to you or to us.
      </p>
    </section>
    <section>
      <H>3. Zema Pro</H>
      <Ul>
        <li>Zema Pro is a paid plan, paid in Ethiopian birr through Chapa. The price is shown before you pay.</li>
        <li>Pro starts once the payment is confirmed and lasts for the period you bought (30 or 365 days). It does not renew automatically: you choose whether to buy again.</li>
        <li>
          If you were charged but did not get Pro, or were charged twice, contact <Mail to={LEGAL.supportEmail} /> with your payment
          reference and we will fix it or refund you. Other refunds are at our discretion unless the law requires them.
        </li>
        <li>We may change prices for future purchases; a change never affects time you already paid for.</li>
      </Ul>
    </section>
    <section>
      <H>4. Artists and uploads</H>
      <Ul>
        <li>Artist accounts are approved by our team. We may ask you to prove your identity and that you control the music you upload.</li>
        <li>
          You may only upload music, cover art and lyrics that you own or have permission to publish. By uploading, you confirm this
          and give Zema a worldwide, non-exclusive licence to store, convert, stream and display that content on Zema, and to use
          short parts of it to promote your music on Zema, for as long as it stays on Zema.
        </li>
        <li>You keep ownership of your music. You can ask us to take a song down at any time.</li>
        <li>Every upload and lyric is reviewed before it goes live, and we may refuse or remove content without paying for it.</li>
        <li>Payments to artists, if any, follow the separate artist agreement in force at the time.</li>
      </Ul>
    </section>
    <section>
      <H>5. What you must not do</H>
      <Ul>
        <li>Upload content that you don't have the rights to, or that is hateful, sexually explicit involving minors, incites violence, or is otherwise illegal under Ethiopian law.</li>
        <li>Fake plays, likes or followers (bots, scripts, paid streams, or repeat-play tricks), or help someone else do it.</li>
        <li>Break, probe or overload our systems, get around access limits, or scrape the service.</li>
        <li>Pretend to be another person or artist.</li>
      </Ul>
      <p className="mt-3">
        We may remove content, reset statistics that come from fake activity, or suspend or close accounts that break these rules.
        Where we can, we tell you why.
      </p>
    </section>
    <section>
      <H>6. Copyright</H>
      <p>
        We respect the rights of musicians and songwriters. If you think something on Zema infringes your copyright, use our{' '}
        <button type="button" onClick={() => onNavigate('copyright')} className="text-[#00ddfa] hover:underline cursor-pointer">
          copyright form
        </button>
        . Accounts that repeatedly upload infringing content are closed.
      </p>
    </section>
    <section>
      <H>7. AI features</H>
      <p>
        Some features (such as the Amharic lyrics helper and AI music generation for Pro members) use Google's Gemini models. Their
        output can be wrong or unoriginal; check it before you rely on it or publish it, and don't use it to copy someone else's work.
      </p>
    </section>
    <section>
      <H>8. Ending your account</H>
      <p>
        You can delete your account at any time in Settings. We may suspend or close an account that breaks these terms, or if the
        law requires it. Sections that by their nature should survive (such as ownership, limits of liability and governing law)
        continue after your account ends.
      </p>
    </section>
    <section>
      <H>9. The service "as is"</H>
      <p>
        We work hard to keep Zema running, but we can't promise it will always be available, error-free, or that every song will
        stay on Zema — rights holders can withdraw music. To the extent the law allows, Zema is not liable for indirect or
        consequential losses, and our total liability to you is limited to the amount you paid us in the 12 months before the claim.
        Nothing in these terms limits rights you have as a consumer under Ethiopian law.
      </p>
    </section>
    <section>
      <H>10. Changes, law and contact</H>
      <p>
        If we change these terms we'll update the date above and, for important changes, tell you in the app or by email before they
        take effect. These terms are governed by the laws of the Federal Democratic Republic of Ethiopia, and the courts of Addis
        Ababa have jurisdiction. Questions: <Mail to={LEGAL.supportEmail} />.
      </p>
    </section>
  </Page>
);

// ---------------------------------------------------------------------------- Privacy

export const PrivacyPage: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => (
  <Page title="Privacy Policy" current="privacy" onNavigate={onNavigate}>
    <section>
      <p>
        This policy explains what personal data {LEGAL.companyName} collects when you use Zema, why, who we share it with, and
        your rights. We collect only what we need to run the service, and we never sell your personal data.
      </p>
    </section>
    <section>
      <H>What we collect</H>
      <Ul>
        <li><strong>Account:</strong> your name, email address, phone number (if you give one), and your password stored only as a one-way scrambled hash. If you sign in with Google, we receive your name, email and profile picture from Google.</li>
        <li><strong>Listening:</strong> which songs are played and when, your likes, follows and playlists, and your settings (language, audio quality, data saver).</li>
        <li><strong>Approximate location:</strong> the country you listen from, when our network provider tells us. We do not store your IP address with your plays; we keep only a scrambled code so the same play isn't counted twice.</li>
        <li><strong>Payments:</strong> the plan, amount, date and Chapa reference. Your card or mobile-money details go directly to Chapa; we never see or store them.</li>
        <li><strong>Artists:</strong> what you send in your application (stage name, biography, links, and a proof-of-identity document, which only our staff can see and which we delete as soon as your application is reviewed), and the music, artwork and lyrics you upload.</li>
        <li><strong>Support and reports:</strong> messages you send us, reports you file, and copyright claims (including the claimant's contact details).</li>
        <li><strong>Security logs:</strong> sign-ins, password changes and staff actions, to protect accounts and investigate abuse.</li>
      </Ul>
    </section>
    <section>
      <H>Why we use it</H>
      <Ul>
        <li>To run your account and stream music to you (our contract with you).</li>
        <li>To show artists anonymous statistics about their listeners: totals per day, per country and per hour — never who you are.</li>
        <li>To process Pro payments and keep accounting records (legal obligation).</li>
        <li>To send emails you need: confirming your address, resetting your password, and answers to claims or tickets. We don't send marketing email without your consent.</li>
        <li>To keep Zema safe: stopping fake plays, spam, fraud and abuse (our legitimate interest).</li>
      </Ul>
    </section>
    <section>
      <H>Cookies and storage on your device</H>
      <p>
        We use two essential cookies that keep you signed in. They can't be read by scripts and aren't used for advertising. We also
        save your settings and a copy of your profile in your browser so the app opens quickly. We don't use advertising or
        cross-site tracking cookies.
      </p>
    </section>
    <section>
      <H>Who we share it with</H>
      <p>Only with service providers that help us run Zema, under contracts that limit what they can do with it:</p>
      <Ul>
        <li><strong>Neon</strong> — database hosting.</li>
        <li><strong>Cloudflare</strong> — audio file storage and delivery.</li>
        <li><strong>Resend</strong> — sending account emails.</li>
        <li><strong>Chapa</strong> — payments.</li>
        <li><strong>Google</strong> — Google sign-in (Firebase) and AI features (Gemini). Text you send to an AI feature is processed by Google.</li>
      </Ul>
      <p className="mt-3">
        Some of these providers store data outside Ethiopia, including in the United States and the European Union. We may also share
        data when the law requires it, for example with a court order.
      </p>
    </section>
    <section>
      <H>How long we keep it</H>
      <Ul>
        <li>Your account data: until you delete your account.</li>
        <li>Play records: kept to calculate artist statistics and payments, but they are no longer linked to you after you delete your account.</li>
        <li>Payment records: kept for as long as tax and accounting law requires, without your name after account deletion.</li>
        <li>Security logs: only as long as needed to protect accounts and investigate abuse.</li>
      </Ul>
    </section>
    <section>
      <H>Your rights</H>
      <p>
        Under Ethiopian data protection law you can ask to see the data we hold about you, correct it, delete it, or object to how we
        use it. You can delete your account yourself in <strong>Settings → Delete account</strong>. For anything else, email{' '}
        <Mail to={LEGAL.privacyEmail} /> from the address on your account; we answer within 30 days. If you're unhappy with our answer,
        you can complain to the Ethiopian data protection authority.
      </p>
    </section>
    <section>
      <H>Children</H>
      <p>
        Zema is not for children under {LEGAL.minimumAge}. If you believe a child under {LEGAL.minimumAge} has an account, contact{' '}
        <Mail to={LEGAL.privacyEmail} /> and we'll delete it.
      </p>
    </section>
    <section>
      <H>Security and changes</H>
      <p>
        We protect your data with encrypted connections, hashed passwords, sign-in limits and access controls for our staff. No system
        is perfectly secure; if a breach affects you, we'll tell you and the authorities as the law requires. If we change this
        policy we'll update the date above and tell you about important changes in the app or by email.
      </p>
      <p className="mt-3">
        Contact: {LEGAL.companyName}, {LEGAL.address} · <Mail to={LEGAL.privacyEmail} />
      </p>
    </section>
  </Page>
);

// ---------------------------------------------------------------------------- Copyright

interface SongHit {
  id: string;
  title: string;
  artistName: string;
  coverUrl?: string;
}

const field =
  'mt-1 w-full bg-[#1c1b1d] border border-[#3b494c] rounded-lg px-3 py-2.5 text-sm text-[#e5e1e4] placeholder-[#859397]/70 outline-none focus:border-[#00ddfa]';

const SongPicker: React.FC<{ value: SongHit | null; onChange: (s: SongHit | null) => void }> = ({ value, onChange }) => {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SongHit[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return setHits([]);
    const t = setTimeout(() => {
      api
        .get<{ songs: SongHit[] }>(`/api/search?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setHits((r.songs || []).slice(0, 6)))
        .catch(() => setHits([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  if (value)
    return (
      <div className="mt-1 flex items-center justify-between gap-3 bg-[#1c1b1d] border border-[#00ddfa]/50 rounded-lg px-3 py-2.5">
        <span className="text-sm">
          <strong className="text-white">{value.title}</strong> <span className="text-[#bac9cd]">by {value.artistName}</span>
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-xs text-[#00ddfa] hover:underline cursor-pointer">
          Change
        </button>
      </div>
    );
  return (
    <div className="relative">
      <input className={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by song title or artist" />
      {hits.length > 0 && (
        <ul className="absolute z-10 left-0 right-0 mt-1 bg-[#201f22] border border-[#3b494c] rounded-lg overflow-hidden shadow-xl">
          {hits.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(s);
                  setQ('');
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-[#2a2a2c] cursor-pointer"
              >
                <strong className="text-white">{s.title}</strong> <span className="text-[#bac9cd]">by {s.artistName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const CopyrightPage: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { user } = useAuth();
  const signedIn = user && user.role !== 'guest';
  const [song, setSong] = useState<SongHit | null>(null);
  const [f, setF] = useState({
    claimantName: signedIn ? user!.name : '',
    claimantEmail: signedIn && !user!.email.endsWith('@phone.zema.et') ? user!.email : '',
    claimantPhone: '',
    organization: '',
    relationship: '' as '' | 'owner' | 'agent',
    contentUrl: '',
    originalWork: '',
    details: '',
    signature: '',
    goodFaith: false,
    accurate: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ reference: string }>('/api/copyright-claims', {
        ...f,
        songId: song?.id,
        contentUrl: song ? `${song.title} by ${song.artistName} (song ${song.id})${f.contentUrl ? ` — ${f.contentUrl}` : ''}` : f.contentUrl,
      });
      setReference(r.reference);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Copyright" current="copyright" onNavigate={onNavigate}>
      {reference ? (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-2" role="status">
          <h2 className="text-xl font-bold text-emerald-300">Claim received — reference {reference}</h2>
          <p>
            We emailed a confirmation to <strong>{f.claimantEmail}</strong>. Our team reviews claims within 5 working days and will
            email you the decision. Please keep the reference.
          </p>
        </section>
      ) : (
        <>
          <section>
            <p>
              Zema only streams music that artists and rights holders have the right to publish. If you own the copyright in a song,
              recording, artwork or lyrics, or are authorised to act for the owner, and you believe something on Zema uses it without
              permission, tell us with the form below. We review every claim, remove infringing content, and close accounts that
              infringe repeatedly. This process follows Ethiopia's copyright and neighbouring rights law.
            </p>
          </section>
          <section>
            <H>What happens next</H>
            <ol className="list-decimal pl-6 space-y-1.5">
              <li>You get an email with a reference number.</li>
              <li>Our team checks the claim, usually within 5 working days. We may contact you for more evidence.</li>
              <li>If the claim is valid, we remove the content and tell the uploader, including your name and the reason, so they can respond.</li>
              <li>You get an email with the decision.</li>
            </ol>
            <p className="mt-3 text-sm text-[#bac9cd]">
              Knowingly sending a false claim can make you legally responsible for the harm it causes. If you aren't sure the use is
              infringing, consider asking a lawyer first. You can also write to <Mail to={LEGAL.copyrightEmail} />.
            </p>
          </section>

          <form onSubmit={submit} className="space-y-6 bg-[#1a191b] border border-white/10 rounded-2xl p-6" aria-labelledby="claim-form">
            <h2 id="claim-form" className="text-xl font-bold text-white">
              File a copyright claim
            </h2>

            <fieldset className="grid sm:grid-cols-2 gap-4">
              <legend className="text-sm font-bold text-[#00ddfa] mb-2 sm:col-span-2">About you</legend>
              <label className="text-sm">
                Full legal name *
                <input className={field} value={f.claimantName} onChange={set('claimantName')} autoComplete="name" required />
              </label>
              <label className="text-sm">
                Email *
                <input className={field} type="email" value={f.claimantEmail} onChange={set('claimantEmail')} autoComplete="email" required />
              </label>
              <label className="text-sm">
                Phone
                <input className={field} type="tel" value={f.claimantPhone} onChange={set('claimantPhone')} autoComplete="tel" placeholder="+251…" />
              </label>
              <label className="text-sm">
                Company / label (if any)
                <input className={field} value={f.organization} onChange={set('organization')} autoComplete="organization" />
              </label>
              <label className="text-sm sm:col-span-2">
                You are… *
                <select className={field} value={f.relationship} onChange={set('relationship')} required>
                  <option value="">Choose one</option>
                  <option value="owner">The copyright owner</option>
                  <option value="agent">Authorised to act for the owner (label, publisher, manager, lawyer)</option>
                </select>
              </label>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-sm font-bold text-[#00ddfa] mb-2">The content</legend>
              <label className="block text-sm">
                Which song on Zema? *
                <SongPicker value={song} onChange={setSong} />
              </label>
              <label className="block text-sm">
                {song ? 'Anything else we should know about where it appears (optional)' : "Can't find it? Describe where it appears on Zema *"}
                <input
                  className={field}
                  value={f.contentUrl}
                  onChange={set('contentUrl')}
                  required={!song}
                  placeholder="Song title, artist name, album, or the link you were sent"
                />
              </label>
              <label className="block text-sm">
                Your original work *
                <textarea
                  className={`${field} min-h-[90px]`}
                  value={f.originalWork}
                  onChange={set('originalWork')}
                  required
                  placeholder="Title, artist/author, release date, and where it is published (e.g. YouTube link, album, registration number)"
                />
              </label>
              <label className="block text-sm">
                What is infringing, and why? *
                <textarea
                  className={`${field} min-h-[110px]`}
                  value={f.details}
                  onChange={set('details')}
                  required
                  placeholder="e.g. the full recording was uploaded by someone else; the lyrics are mine; the cover art is my photograph"
                />
              </label>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-bold text-[#00ddfa] mb-2">Statements</legend>
              <label className="flex gap-3 text-sm items-start cursor-pointer">
                <input type="checkbox" className="mt-1 accent-[#00ddfa]" checked={f.goodFaith} onChange={set('goodFaith')} />
                <span>I believe in good faith that this use is not authorised by the copyright owner, their agent, or the law.</span>
              </label>
              <label className="flex gap-3 text-sm items-start cursor-pointer">
                <input type="checkbox" className="mt-1 accent-[#00ddfa]" checked={f.accurate} onChange={set('accurate')} />
                <span>The information in this claim is accurate, and I am the owner or authorised to act for the owner.</span>
              </label>
              <label className="block text-sm pt-2">
                Signature — type your full legal name *
                <input className={field} value={f.signature} onChange={set('signature')} required placeholder={f.claimantName || 'Your full name'} />
              </label>
            </fieldset>

            {error && (
              <p role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || !f.goodFaith || !f.accurate}
              className="w-full bg-[#00ddfa] text-[#001f25] py-3 rounded-xl font-bold hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {busy ? 'Sending…' : 'Submit claim'}
            </button>
          </form>
        </>
      )}
    </Page>
  );
};
