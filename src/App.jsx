import { useEffect, useRef, useState } from 'react';
import SudokuGame from './SudokuGame.jsx';
import { makePuzzle, NAMES } from './sudoku.js';
import { useTheme } from './theme.js';
import { clamp, prefersStill, useReveals, useScrollProgress } from './motion.js';

const EMAIL = 'pesaravaimanohar.dev@gmail.com';
const GITHUB = 'https://github.com/pesaravaimanohar';
const mail = subject => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

const LINKS = {
  humanos: 'https://manohar-lifeos-website.vercel.app',
  karcha: 'https://manohar-finance.vercel.app',
  shootly: 'https://shootly-reels.vercel.app',
  trupthi: 'https://trupthi-restaurant.vercel.app',
  yaws: 'https://yaws-redesign-demo.vercel.app',
  idcard: 'https://id-card-generation-seven.vercel.app',
  sudoku: '/games/sudoku',
};

const NAV = [
  { label: 'Apps', href: '#apps' },
  { label: 'Websites', href: '#websites' },
  { label: 'Highlights', href: '#highlights' },
  { label: 'Work with me', href: '#work-with-me' },
  { label: 'About', href: '#about' },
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

function Phone({ src, alt = '', className = '', children, eager }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen">
        {src && <img src={src} alt={alt} width="620" height="1414" loading={eager ? 'eager' : 'lazy'} />}
        {children}
      </div>
    </div>
  );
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

function Header({ theme, choose }) {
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
          {NAV.map(item => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <div className="nav-end">
          <ThemeSwitch theme={theme} choose={choose} />
          <a className="pill pill-small" href="#contact" onClick={() => setOpen(false)}>Contact</a>
          <button className="menu-button" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><span /><span /></button>
        </div>
      </div>
      <nav className="menu" id="menu" aria-label="Mobile" inert={!open}>
        {NAV.map((item, i) => <a key={item.href} href={item.href} style={{ '--i': i }} onClick={() => setOpen(false)}>{item.label}</a>)}
      </nav>
    </header>
  );
}

/* ---------- hero: the laptop rises as you scroll, then two phones slide out ---------- */

function Hero({ theme }) {
  const ref = useScrollProgress((p, el) => {
    el.style.setProperty('--rise', clamp(p / 0.6));
    el.style.setProperty('--fan', clamp((p - 0.45) / 0.45));
  });
  return (
    <section className="hero" id="top" ref={ref} aria-labelledby="hero-title">
      <div className="hero-pin">
        <div className="hero-copy">
          <h1 id="hero-title">Manohar Pesaravai</h1>
          <p className="hero-line">Websites and apps, designed and built end to end.</p>
          <p className="hero-sub">Web developer in Bengaluru, open to full-time roles and freelance projects.</p>
          <div className="actions">
            <PillLink href="#apps">See my work</PillLink>
            <TextLink href="#contact">Get in touch</TextLink>
          </div>
        </div>
        <div className="hero-stage">
          <Phone className="hero-phone hero-phone-left" src={`/work/karcha-home-${theme}.webp`} alt="Karcha, a money tracker, showing net worth and bills" eager />
          <div className="laptop">
            <div className="laptop-screen"><img src={`/work/humanos-desktop-${theme}.webp`} alt="Human OS, a life dashboard, open on a laptop" width="1920" height="1200" fetchPriority="high" /></div>
            <div className="laptop-base" aria-hidden="true" />
          </div>
          <Phone className="hero-phone hero-phone-right" src={`/work/humanos-today-${theme}.webp`} alt="Human OS on a phone, showing today's weight, sleep and steps" eager />
        </div>
      </div>
    </section>
  );
}

/* ---------- statement: words light up with the scroll ---------- */

const STATEMENT = 'I take a product from the first sketch to the live link. The screens people touch, the database behind them, and every small detail in between.'.split(' ');

function Statement() {
  const ref = useScrollProgress((p, el) => {
    const words = el.querySelectorAll('.word');
    const head = p * 1.15 * words.length;
    words.forEach((word, i) => { word.style.opacity = prefersStill() ? 1 : 0.16 + 0.84 * clamp((head - i) / 3); });
  });
  return (
    <section className="statement" ref={ref} aria-label="What I do">
      <div className="statement-pin">
        <p><span className="sr-only">{STATEMENT.join(' ')}</span><span aria-hidden="true">{STATEMENT.map((word, i) => <span className="word" key={i}>{word} </span>)}</span></p>
      </div>
    </section>
  );
}

/* ---------- Human OS: one phone, three screens ---------- */

const HUMAN_STEPS = [
  { id: 'today', title: 'Your whole day, on one screen.', text: 'Weight, sleep, steps, food and habits sit together as widgets you can rearrange.', alt: 'The Today screen in Human OS' },
  { id: 'fitness', title: 'Log a meal in seconds.', text: 'Calories, protein, carbs, fat and water update as you add them, with a separate tab for training.', alt: 'The Fitness screen in Human OS, with calories and water' },
  { id: 'habits', title: 'Habits that keep their streak.', text: 'Check off the day, then look back by week, month or year to see what stuck.', alt: 'The Habits screen in Human OS, with five habits done' },
];

function HumanOS({ theme }) {
  const [active, setActive] = useState(0);
  const ref = useScrollProgress(p => setActive(Math.min(2, Math.floor(p * 3))));
  const jump = index => {
    const el = ref.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * ((index + 0.5) / 3), behavior: prefersStill() ? 'auto' : 'smooth' });
  };
  return (
    <section className="human" id="apps" aria-labelledby="human-title">
      <div className="section-head" data-reveal>
        <h2 id="human-title">Human OS</h2>
        <p className="lead">One place for your day, body and mind.</p>
        <div className="actions">
          <PillLink href={LINKS.humanos} label="Open Human OS">Open the app</PillLink>
          <TextLink href={mail('A question about Human OS')}>Ask how I built it</TextLink>
        </div>
      </div>
      <div className="viewer" ref={ref}>
        <div className="viewer-pin">
          <ol className="viewer-steps">
            {HUMAN_STEPS.map((step, i) => (
              <li key={step.id} className={i === active ? 'is-active' : ''}>
                <button type="button" aria-current={i === active ? 'step' : undefined} onClick={() => jump(i)}>{step.title}</button>
                <div className="viewer-text"><p>{step.text}</p></div>
              </li>
            ))}
          </ol>
          <Phone className="viewer-phone">
            {HUMAN_STEPS.map((step, i) => (
              <img key={step.id} className={`viewer-screen${i <= active ? ' is-shown' : ''}`} src={`/work/humanos-${step.id}-${theme}.webp`} alt={i === active ? step.alt : ''} aria-hidden={i !== active} width="620" height="1414" />
            ))}
          </Phone>
        </div>
      </div>
    </section>
  );
}

/* ---------- Karcha: three phones open like a hand of cards ---------- */

function Karcha({ theme }) {
  const ref = useScrollProgress((p, el) => el.style.setProperty('--open', clamp((p - 0.35) / 0.6)), 'enter');
  return (
    <section className="karcha" aria-labelledby="karcha-title">
      <div className="section-head" data-reveal>
        <h2 id="karcha-title">Karcha</h2>
        <p className="lead">Every bill, balance and investment. Settled.</p>
        <div className="actions"><PillLink href={LINKS.karcha} label="Open Karcha">Open the app</PillLink></div>
      </div>
      <div className="fan" ref={ref}>
        <Phone className="fan-left" src={`/work/karcha-bills-${theme}.webp`} alt="Karcha bills screen, listing what is left to pay this month" />
        <Phone className="fan-middle" src={`/work/karcha-home-${theme}.webp`} alt="Karcha home screen, showing net worth across bank, funds and stocks" />
        <Phone className="fan-right" src={`/work/karcha-invest-${theme}.webp`} alt="Karcha invest screen, showing portfolio returns" />
      </div>
      <ul className="facts" data-reveal>
        <li><strong>EMIs, rent and subscriptions</strong> in one monthly list.</li>
        <li><strong>Works offline,</strong> then syncs when you reconnect.</li>
        <li><strong>Mutual funds and stocks</strong> beside your bank balance.</li>
      </ul>
    </section>
  );
}

/* ---------- websites: product tiles ---------- */

function Tile({ id, name, line, href, action, className, children, note }) {
  return (
    <article className={`tile ${className}`} aria-labelledby={`${id}-title`} data-reveal>
      <div className="tile-copy">
        <h3 id={`${id}-title`}>{name}</h3>
        <p>{line}</p>
        <div className="actions"><TextLink href={href} label={`${action}: ${name}`}>{action}</TextLink></div>
        {note && <p className="tile-note">{note}</p>}
      </div>
      <a className="tile-art" href={href} tabIndex={-1} aria-hidden="true" {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</a>
    </article>
  );
}

const PREVIEW = makePuzzle('easy', 'portfolio-preview').puzzle;

function Websites() {
  return (
    <section className="websites" id="websites" aria-labelledby="websites-title">
      <h2 className="big-title" id="websites-title" data-reveal>Websites that open the door for a business.</h2>
      <div className="tiles">
        <Tile id="shootly" className="tile-wide tile-shootly" name="Shootly" line="Book a local creator to film reels for your shop." href={LINKS.shootly} action="Visit the site">
          <div className="browser"><img src="/work/shootly-desktop.webp" alt="" width="1266" height="791" loading="lazy" /></div>
          <Phone src="/work/shootly-phone.webp" />
        </Tile>
        <Tile id="trupthi" className="tile-trupthi" name="Trupthi" line="A restaurant site with a menu of 237 dishes you can search." href={LINKS.trupthi} action="Visit the site">
          <Phone src="/work/trupthi-phone.webp" />
        </Tile>
        <Tile id="yaws" className="tile-yaws" name="YAWS" line="A redesign concept for a creator booking platform." href={LINKS.yaws} action="Try the demo">
          <div className="browser"><img src="/work/yaws-desktop.webp" alt="" width="1266" height="729" loading="lazy" /></div>
        </Tile>
        <Tile id="idcard" className="tile-idcard" name="ID Card Generator" line="Fill in a form and download a finished college ID card." href={LINKS.idcard} action="Make a card">
          <div className="browser"><img src="/work/idcard-desktop.webp" alt="" width="1120" height="390" loading="lazy" /></div>
        </Tile>
        <Tile id="sudoku" className="tile-sudoku" name="Names Sudoku" line="The classic puzzle, played with six friends' names." href={LINKS.sudoku} action="Play a round">
          <div className="mini-board">{PREVIEW.map((value, i) => <span key={i} className={value ? 'filled' : ''} style={{ '--n': i }}>{value ? NAMES[value - 1] : ''}</span>)}</div>
        </Tile>
      </div>
    </section>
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
          <div className="split" aria-hidden="true">
            <img src="/work/karcha-home-light.webp" alt="" width="620" height="1414" loading="lazy" />
            <img src="/work/karcha-home-dark.webp" alt="" width="620" height="1414" loading="lazy" />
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
          <div className="sync" aria-hidden="true"><span>Saved on this phone</span><b /><span>Synced</span></div>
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

/* ---------- about and contact ---------- */

function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <div className="about-photo" data-reveal><img src="/manohar-pesaravai.webp" alt="Manohar Pesaravai, smiling in a dark suit and white shirt" width="1122" height="1402" loading="lazy" /></div>
      <div className="about-copy" data-reveal>
        <h2 className="big-title" id="about-title">Hi, I’m Manohar.</h2>
        <p>I’m a web developer based in Bengaluru, Karnataka. I build the tools I want to use every day, then keep refining them until they feel simple.</p>
        <p>That habit gave me Human OS and Karcha. I bring the same care to a team’s product or a business’s first website.</p>
      </div>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied('Email address copied'); }
    catch { setCopied(`Copying is blocked here. The address is ${EMAIL}`); }
  };
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(''), 4000); return () => clearTimeout(id); }, [copied]);
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <h2 id="contact-title" data-reveal>Let’s build something good.</h2>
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
      <p>Screens of Human OS and Karcha show sample data. YAWS is an independent redesign concept. The dosa photograph on the Trupthi site is by Rakesh Origanti, <a href="https://commons.wikimedia.org/wiki/File:Plain_Dosa_with_Peanut_Chutney.jpg" target="_blank" rel="noreferrer">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>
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
      <main id="main">
        <Hero theme={theme} />
        <Statement />
        <HumanOS theme={theme} />
        <Karcha theme={theme} />
        <Websites />
        <Highlights />
        <WorkWithMe />
        <About />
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
