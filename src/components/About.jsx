import { Zap, Handshake, Layers } from 'lucide-react';

/* ─── "Why CollabX?" feature cards ─────────────────────────── */
const FEATURES = [
  {
    icon: <Zap size={26} />,
    title: 'Smart Matching',
    description:
      'Our AI-powered engine analyses audience demographics, niche, and engagement to surface the ideal creator–brand pairing every time.',
  },
  {
    icon: <Handshake size={26} />,
    title: 'Easy Collaboration',
    description:
      'Unified workspace with integrated messaging, shared briefs, approval flows, and deliverable tracking — no scattered emails.',
  },
  {
    icon: <Layers size={26} />,
    title: 'Flexible Work',
    description:
      'Run a one-off sponsored post or a year-long ambassador program. Milestone-based contracts adapt to any deal structure.',
  },
];

/* ─── "How it Works" steps ───────────────────────────────────── */
const CREATOR_STEPS = [
  { step: '01', title: 'Create your profile', desc: 'Showcase your niche, audience, and past work.' },
  { step: '02', title: 'Browse brand deals', desc: 'Filter by category, budget, and timeline.' },
  { step: '03', title: 'Collaborate & earn', desc: 'Deliver content and get paid securely via escrow.' },
];

const BRAND_STEPS = [
  { step: '01', title: 'Post a campaign', desc: 'Define goals, budget, and creative direction.' },
  { step: '02', title: 'Review matched creators', desc: 'Shortlist, message, and negotiate terms.' },
  { step: '03', title: 'Track performance', desc: 'Real-time analytics until the campaign closes.' },
];

/* ─── Small reusable components ──────────────────────────────── */
const FeatureCard = ({ icon, title, description }) => (
  <div className="group flex flex-col gap-4 p-7 rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
    <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-colors duration-300">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-gray-900">{title}</h3>
    <p className="text-gray-500 leading-relaxed text-[15px]">{description}</p>
  </div>
);

const StepItem = ({ step, title, desc }) => (
  <li className="flex gap-5">
    <span className="flex-shrink-0 w-10 h-10 rounded-full bg-violet-600 text-white flex items-center justify-center text-sm font-bold">
      {step}
    </span>
    <div>
      <p className="font-semibold text-gray-900">{title}</p>
      <p className="text-sm text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
    </div>
  </li>
);

/* ─── About section ──────────────────────────────────────────── */
const About = () => (
  <section id="about" className="bg-gray-50 py-24 px-4 sm:px-6 lg:px-8">
    <div className="max-w-7xl mx-auto space-y-24">

      {/* ── Why CollabX? ── */}
      <div>
        <div className="text-center mb-14">
          <span className="inline-block px-4 py-1.5 rounded-full bg-violet-100 text-violet-700 text-sm font-semibold mb-4">
            Why CollabX?
          </span>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
            Built for the way deals actually work
          </h2>
          <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
            Stop juggling DMs, spreadsheets, and bank transfers. CollabX puts
            every part of the collaboration lifecycle in one place.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </div>
      </div>

      {/* ── How it Works ── */}
      <div>
        <div className="text-center mb-14">
          <span className="inline-block px-4 py-1.5 rounded-full bg-fuchsia-100 text-fuchsia-700 text-sm font-semibold mb-4">
            How it Works
          </span>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">
            Up and running in minutes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Creators column */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-9 h-9 rounded-lg bg-violet-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6-6m-6 6l-2 2a2.828 2.828 0 01-4-4l2-2m4 4V19h6" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900">For Creators</h3>
            </div>
            <ul className="space-y-6">
              {CREATOR_STEPS.map((s) => <StepItem key={s.step} {...s} />)}
            </ul>
          </div>

          {/* Brands column */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-9 h-9 rounded-lg bg-fuchsia-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h18M3 12h18M3 17h18" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900">For Brands</h3>
            </div>
            <ul className="space-y-6">
              {BRAND_STEPS.map((s) => <StepItem key={s.step} {...s} />)}
            </ul>
          </div>
        </div>
      </div>

      {/* ── CTA Banner ── */}
      <div className="rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-10 sm:p-14 text-center text-white shadow-xl">
        <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">
          Ready to start your first collaboration?
        </h2>
        <p className="text-violet-200 text-lg mb-8 max-w-xl mx-auto">
          Join 12,000+ creators and brands already growing with CollabX.
          Your next deal is one click away.
        </p>
        <a
          href="/signup"
          className="inline-block px-10 py-4 rounded-xl bg-white text-violet-700 font-bold text-base hover:bg-violet-50 transition-colors duration-200 shadow-md hover:shadow-lg"
        >
          Create Free Account
        </a>
      </div>

    </div>
  </section>
);

export default About;
