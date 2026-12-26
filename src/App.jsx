import { useEffect, useRef, useState } from 'react';
import SudokuGame from './SudokuGame.jsx';
import { useTheme } from './theme.js';
import { prefersStill, useReveals, useScrollProgress, useCurrentSection, useJelly } from './motion.js';

const EMAIL = 'pesaravaimanohar.dev@gmail.com';
const GITHUB = 'https://github.com/pesaravaimanohar';
const mail = subject => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

const LINKS = {
  humanos: 'https://manohar-lifeos-website.vercel.app',
  karcha: 'https://manohar-finance.vercel.app',
  shootly: 'https://shootly-reels.vercel.app',
  trupthi: 'https://trupthi-restaurant.vercel.app',
  idcard: 'https://id-card-generation-seven.vercel.app',
};

const NAV = [
  { label: 'About', href: '#about' },
  { label: 'Apps', href: '#apps' },
  { label: 'Websites', href: '#websites' },
  { label: 'Highlights', href: '#highlights' },
  { label: 'Work with me', href: '#work-with-me' },
];

/* ---------- small pieces ---------- */

function Icon({ name }) {
  const paths = {
    chevron: <path d="m9 5 7 7-7 7" />,
    back: <path d="m15 5-7 7 7 7" />,
    sun: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5" /></>,
    moon: <path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2Z" />,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function TextLink({ href, children, label }) {
  const outside = href.startsWith('http');
  return (
    <a className="text-link" href={href} aria-label={label} {...(outside ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {children}<Icon name="chevron" />
    </a>
  );
}

function PillLink({ href, children, label, quiet }) {
  const outside = href.startsWith('http');
  return <a className={`pill${quiet ? ' pill-quiet' : ''}`} href={href} aria-label={label} {...(outside ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</a>;
}

function Phone({ src }) {
  return <div className="phone"><div className="phone-screen"><img src={src} alt="" width="620" height="1414" loading="lazy" /></div></div>;
}

/* ---------- header ---------- */

function ThemeSwitch({ theme, choose }) {
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button className="theme-switch" type="button" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={event => choose(next, event.currentTarget)}>
      <span className="theme-icons" data-show={theme}><Icon name="sun" /><Icon name="moon" /></span>
    </button>
  );
}

const SECTIONS = ['about', 'apps', 'websites', 'highlights', 'work-with-me', 'contact'];

function Header({ theme, choose }) {
  const current = useCurrentSection(SECTIONS);
  const pill = useJelly(NAV.some(item => item.href === `#${current}`) ? current : null);
  const here = href => (href === `#${current}` ? 'location' : undefined);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') setOpen(false); };
    const wide = window.matchMedia('(min-width: 834px)');
    const onWide = () => { if (wide.matches) setOpen(false); };
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => { window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide); };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    return () => document.documentElement.classList.remove('menu-open');
  }, [open]);

  return (
    <header className={`nav${open ? ' is-open' : ''}`}>
      <div className="nav-row">
        <a className="nav-name" href="#top" onClick={() => setOpen(false)}>Manohar Pesaravai</a>
        <nav className="nav-links" aria-label="Main">
          <span className="nav-pill" ref={pill} aria-hidden="true" />
          {NAV.map(item => <a key={item.href} href={item.href} aria-current={here(item.href)}>{item.label}</a>)}
        </nav>
        <div className="nav-end">
          <ThemeSwitch theme={theme} choose={choose} />
          <a className="pill pill-small" href="#contact" onClick={() => setOpen(false)}>Contact</a>
          <button className="menu-button" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><span /><span /></button>
        </div>
      </div>
      <nav className="menu" id="menu" aria-label="Mobile" inert={!open}>
        {NAV.map((item, i) => <a key={item.href} href={item.href} aria-current={here(item.href)} style={{ '--i': i }} onClick={() => setOpen(false)}>{item.label}</a>)}
      </nav>
    </header>
  );
}

/* ---------- the 3D world behind the page ---------- */

/* One canvas stays fixed behind the page. Its camera travels as the page scrolls.
   Three.js loads after the text, and the page falls back to pictures without WebGL. */
function World({ theme, onFlat }) {
  const canvas = useRef(null);
  const world = useRef(null);
  const latest = useRef(theme);
  latest.current = theme;
  useEffect(() => { world.current?.setTheme(theme); }, [theme]);
  useEffect(() => {
    let gone = false;
    const nav = document.querySelector('.nav');
    import('./world/world.js')
      .then(({ createWorld }) => (gone ? null : createWorld({ canvas: canvas.current, theme: latest.current, still: prefersStill(), onTint: color => nav.style.setProperty('--tint', color) })))
      .then(made => {
        if (!made) return;
        if (gone) { made.dispose(); return; }
        world.current = made;
        if (latest.current !== theme) made.setTheme(latest.current);
        canvas.current.classList.add('is-ready');
      })
      .catch(error => { console.warn('The 3D view could not start, so pictures are shown instead.', error); if (!gone) onFlat(); });
    return () => { gone = true; world.current?.dispose(); world.current = null; };
  }, []);
  return <canvas className="world" ref={canvas} aria-hidden="true" />;
}

/* A section with its text pinned beside a 3D desk. The desk itself is drawn by the world. */
function Scene({ id, name, view, picture, flat, tall, pinRef, children }) {
  return (
    <section className="scene" id={id} aria-labelledby={`${id}-title`} style={{ '--tall': tall }} ref={pinRef}>
      <div className="scene-pin">
        <div className="scene-copy">
          <h2 id={`${id}-title`}>{name}</h2>
          {children}
        </div>
        <div className="scene-view" role="img" aria-label={view}>{flat && <img src={picture} alt="" />}</div>
      </div>
    </section>
  );
}

function Hero({ theme, flat }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title">Manohar Pesaravai</h1>
        <p className="hero-line">Websites and apps, designed and built end to end.</p>
        <p className="hero-sub">Web developer in Bengaluru, open to full-time roles and freelance projects.</p>
        <div className="actions">
          <PillLink href="#apps">See my work</PillLink>
          <TextLink href="#contact">Get in touch</TextLink>
        </div>
      </div>
      <div className="scene-view" role="img" aria-label="A desk with a laptop and two phones, running Human OS and Karcha">{flat && <img src={`/work/humanos-desktop-${theme}.webp`} alt="" />}</div>
    </section>
  );
}

function About({ flat }) {
  return (
    <Scene id="about" name="Hi, I’m Manohar." view="A framed portrait of Manohar in a dark suit and white shirt, standing on a walnut desk" picture="/manohar-pesaravai.webp" flat={flat} tall={1.7}>
      <p>I’m a web developer based in Bengaluru, Karnataka. I build the tools I want to use every day, then keep refining them until they feel simple.</p>
      <p>That habit gave me Human OS and Karcha. I bring the same care to a team’s product or a business’s first website.</p>
    </Scene>
  );
}

/* ---------- Human OS: one phone, three screens ---------- */

const HUMAN_STEPS = [
  { id: 'today', title: 'Your whole day, on one screen.', text: 'Weight, sleep, steps, food and habits sit together as widgets you can rearrange.' },
  { id: 'fitness', title: 'Log a meal in seconds.', text: 'Calories, protein, carbs, fat and water update as you add them, with a separate tab for training.' },
  { id: 'habits', title: 'Habits that keep their streak.', text: 'Check off the day, then look back by week, month or year to see what stuck.' },
];

function HumanOS({ theme, flat }) {
  const [active, setActive] = useState(0);
  const ref = useScrollProgress(p => setActive(Math.min(2, Math.floor(p * 3))));
  const jump = index => {
    const el = ref.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * ((index + 0.5) / 3), behavior: prefersStill() ? 'auto' : 'smooth' });
  };
  return (
    <Scene id="apps" name="Human OS" view={`A phone inside three activity rings, showing the ${HUMAN_STEPS[active].id} screen of Human OS`} picture={`/work/humanos-${HUMAN_STEPS[active].id}-${theme}.webp`} flat={flat} tall={3.6} pinRef={ref}>
      <p className="lead">One place for your day, body and mind.</p>
      <ol className="steps">
        {HUMAN_STEPS.map((step, i) => (
          <li key={step.id} className={i === active ? 'is-active' : ''}>
            <button type="button" aria-current={i === active ? 'step' : undefined} onClick={() => jump(i)}>{step.title}</button>
            <div className="step-text"><p>{step.text}</p></div>
          </li>
        ))}
      </ol>
      <div className="actions">
        <PillLink href={LINKS.humanos} label="Open Human OS">Open the app</PillLink>
        <TextLink href={mail('A question about Human OS')}>Ask how I built it</TextLink>
      </div>
    </Scene>
  );
}

function Karcha({ theme, flat }) {
  return (
    <Scene id="karcha" name="Karcha" view="Two phones showing Karcha, with rupee coins stacking up into a rising chart" picture={`/work/karcha-home-${theme}.webp`} flat={flat} tall={2.2}>
      <p className="lead">Every bill, balance and investment. Settled.</p>
      <ul className="facts">
        <li><strong>EMIs, rent and subscriptions</strong> in one monthly list.</li>
        <li><strong>Works offline,</strong> then syncs when you reconnect.</li>
        <li><strong>Mutual funds and stocks</strong> beside your bank balance.</li>
      </ul>
      <div className="actions"><PillLink href={LINKS.karcha} label="Open Karcha">Open the app</PillLink></div>
    </Scene>
  );
}

/* ---------- three websites, each on its own set ---------- */

function Websites({ flat }) {
  return (
    <>
      <Scene id="websites" name="Shootly" view="A phone showing Shootly, mounted in a ring light beside a clapperboard" picture="/work/shootly-phone.webp" flat={flat} tall={2}>
        <p className="lead">Book a local creator to film reels for your shop.</p>
        <p>Choose your kind of business, a city and a date. The first screen is the booking itself.</p>
        <div className="actions"><PillLink href={LINKS.shootly} label="Visit the Shootly site">Visit the site</PillLink></div>
      </Scene>
      <Scene id="trupthi" name="Trupthi" view="A dosa on a banana leaf and brass plate, beside a phone showing the Trupthi menu" picture="/work/trupthi-phone.webp" flat={flat} tall={2}>
        <p className="lead">A restaurant with 237 dishes, all easy to find.</p>
        <p>Diners can search the whole menu instead of scrolling through it.</p>
        <div className="actions"><PillLink href={LINKS.trupthi} label="Visit the Trupthi site">Visit the site</PillLink></div>
      </Scene>
      <Scene id="idcard" name="ID Card Generator" view="A finished college ID card swinging on a lanyard beside a stack of cards" picture="/work/idcard-face.webp" flat={flat} tall={2}>
        <p className="lead">Fill in a form, download a finished college ID card.</p>
        <p>Name, photo, signature and blood group fall into place on a ready design.</p>
        <div className="actions"><PillLink href={LINKS.idcard} label="Make an ID card">Make a card</PillLink></div>
      </Scene>
    </>
  );
}

/* ---------- highlights gallery ---------- */

function Highlights() {
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const el = track.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => { update(); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update); }, []);
  const move = direction => {
    const el = track.current;
    el.scrollBy({ left: direction * (el.firstElementChild.offsetWidth + 20), behavior: prefersStill() ? 'auto' : 'smooth' });
  };
  return (
    <section className="highlights" id="highlights" aria-labelledby="highlights-title">
      <div className="gallery-head">
        <h2 className="big-title" id="highlights-title" data-reveal>Look closer. It is all considered.</h2>
      </div>
      <ul className="gallery" ref={track} onScroll={update} tabIndex={0} aria-label="Engineering highlights">
        <li className="card card-split">
          <p><strong>Light and dark, everywhere.</strong> My apps and this page follow your device, or the choice you make.</p>
          <div className="split" data-loop aria-hidden="true">
            <img src="/work/karcha-home-light.webp" alt="" width="620" height="1414" loading="lazy" />
            <div className="split-top"><img src="/work/karcha-home-dark.webp" alt="" width="620" height="1414" loading="lazy" /></div>
          </div>
        </li>
        <li className="card card-lock">
          <p><strong>Private at the database.</strong> In Human OS and Karcha, row-level security means an account can only read its own records.</p>
          <div className="rows" aria-hidden="true">
            {[0, 1, 2, 3, 4].map(i => <span key={i} className={i === 2 ? 'mine' : ''}>{i === 2 ? <>Your records<Icon name="check" /></> : <><i /><Icon name="lock" /></>}</span>)}
          </div>
        </li>
        <li className="card card-chat">
          <p><strong>Talks to AI assistants.</strong> Human OS connects to Claude, so you can log your day in a sentence.</p>
          <div className="chat" aria-hidden="true"><span className="bubble me">Add 500 ml of water</span><span className="bubble">Logged. 1.25 L to go today.</span></div>
        </li>
        <li className="card card-sync">
          <p><strong>Ready without a signal.</strong> Karcha saves to your phone first and catches up when you are back online.</p>
          <div className="sync" data-loop aria-hidden="true"><span>Saved on this phone</span><b /><span>Synced</span></div>
        </li>
        <li className="card card-android">
          <p><strong>From browser to Android.</strong> Human OS and Karcha are packaged as Android apps from the same code.</p>
          <div className="pair" aria-hidden="true"><Phone src="/work/humanos-habits-dark.webp" /><Phone src="/work/karcha-bills-light.webp" /></div>
        </li>
      </ul>
      <div className="gallery-buttons">
        <button type="button" aria-label="Previous highlights" disabled={edge.start} onClick={() => move(-1)}><Icon name="back" /></button>
        <button type="button" aria-label="Next highlights" disabled={edge.end} onClick={() => move(1)}><Icon name="chevron" /></button>
      </div>
    </section>
  );
}

/* ---------- two audiences ---------- */

const STACK = [
  ['Interface', 'React, TypeScript, JavaScript, Next.js, Tailwind CSS, HTML and CSS'],
  ['Data and sign-in', 'Supabase, PostgreSQL, row-level security, Google sign-in'],
  ['Shipping', 'Vercel, Git and GitHub, Vite, Android packaging'],
];
const PROCESS = [
  ['Tell me what you need', 'A few lines about your business and who visits you is enough to start.'],
  ['See it on your phone', 'You get a private preview link and we adjust it together before anyone else sees it.'],
  ['Go live', 'I publish it on your own domain, set up for phones, laptops, light and dark.'],
];

function WorkWithMe() {
  const [tab, setTab] = useState('team');
  const tabs = [['team', 'Hiring for a team'], ['business', 'Building a website']];
  const onKey = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const next = tab === 'team' ? 'business' : 'team';
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <section className="work" id="work-with-me" aria-labelledby="work-title">
      <h2 className="big-title" id="work-title" data-reveal>What brings you here?</h2>
      <div className="tabs" role="tablist" aria-labelledby="work-title" data-tab={tab} onKeyDown={onKey}>
        <span className="tabs-thumb" aria-hidden="true" />
        {tabs.map(([id, label]) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls={`panel-${id}`} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      <div className="panels">
        <div className="panel" id="panel-team" role="tabpanel" aria-labelledby="tab-team" hidden={tab !== 'team'}>
          <h3>A developer who owns the whole feature.</h3>
          <p className="panel-lead">Interface, database, sign-in and release. The apps above are all live, so you can judge the work itself.</p>
          <dl className="spec">{STACK.map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}</dl>
          <div className="actions"><PillLink href={mail('A web development role')}>Email me about a role</PillLink><TextLink href={GITHUB}>See my GitHub</TextLink></div>
        </div>
        <div className="panel" id="panel-business" role="tabpanel" aria-labelledby="tab-business" hidden={tab !== 'business'}>
          <h3>A website your customers enjoy using.</h3>
          <p className="panel-lead">For restaurants, shops, studios and new ideas. You talk to the person who designs it and builds it.</p>
          <ol className="process">{PROCESS.map(([title, detail]) => <li key={title}><h4>{title}</h4><p>{detail}</p></li>)}</ol>
          <div className="actions"><PillLink href={mail('A website for my business')}>Email me about a website</PillLink></div>
        </div>
      </div>
    </section>
  );
}

/* ---------- contact ---------- */

function Contact() {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied('Email address copied'); }
    catch { setCopied(`Copying is blocked here. The address is ${EMAIL}`); }
  };
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(''), 4000); return () => clearTimeout(id); }, [copied]);
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <h2 id="contact-title">Let’s build something good.</h2>
      <p className="lead">Tell me about the role or the website you have in mind.</p>
      <div className="actions">
        <PillLink href={mail('Hello Manohar')}>Email me</PillLink>
        <button className="pill pill-quiet" type="button" onClick={copy}>Copy my address</button>
      </div>
      <p className="contact-status" role="status">{copied || EMAIL}</p>
    </section>
  );
}

function Footer({ choice, choose }) {
  return (
    <footer className="footer">
      <p>Screens of Human OS and Karcha show sample data. 3D lighting and textures are from <a href="https://polyhaven.com" target="_blank" rel="noreferrer">Poly Haven</a>. The dosa photograph on the Trupthi site is by Rakesh Origanti, <a href="https://commons.wikimedia.org/wiki/File:Plain_Dosa_with_Peanut_Chutney.jpg" target="_blank" rel="noreferrer">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
      <div className="footer-row">
        <p>© {new Date().getFullYear()} Manohar Pesaravai. Bengaluru, India.</p>
        <fieldset className="appearance">
          <legend className="sr-only">Appearance</legend>
          {[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map(([value, label]) => (
            <label key={value}><input type="radio" name="appearance" value={value} checked={choice === value} onChange={event => choose(value, event.currentTarget.parentElement)} /><span>{label}</span></label>
          ))}
        </fieldset>
      </div>
    </footer>
  );
}

function Portfolio({ theme, choice, choose }) {
  const [flat, setFlat] = useState(false);
  useReveals();
  /* Fetch the other theme's screens once the page is idle, so switching is instant. */
  useEffect(() => {
    const other = theme === 'dark' ? 'light' : 'dark';
    const id = setTimeout(() => ['humanos-desktop', 'humanos-today', 'humanos-fitness', 'humanos-habits', 'karcha-home', 'karcha-bills', 'karcha-invest'].forEach(name => { new Image().src = `/work/${name}-${other}.webp`; }), 3500);
    return () => clearTimeout(id);
  }, [theme]);
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header theme={theme} choose={choose} />
      {!flat && <World theme={theme} onFlat={() => setFlat(true)} />}
      <main id="main" className={flat ? 'is-flat' : undefined}>
        <Hero theme={theme} flat={flat} />
        <About flat={flat} />
        <HumanOS theme={theme} flat={flat} />
        <Karcha theme={theme} flat={flat} />
        <Websites flat={flat} />
        <Highlights />
        <WorkWithMe />
        <Contact />
      </main>
      <Footer choice={choice} choose={choose} />
    </>
  );
}

export default function App() {
  const appearance = useTheme();
  return window.location.pathname.replace(/\/$/, '') === '/games/sudoku'
    ? <SudokuGame themeSwitch={<ThemeSwitch theme={appearance.theme} choose={appearance.choose} />} />
    : <Portfolio {...appearance} />;
}
