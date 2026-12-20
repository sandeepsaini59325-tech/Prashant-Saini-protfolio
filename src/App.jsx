import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Menu,
  MessageCircle,
  Moon,
  RotateCcw,
  Send,
  Sun,
  X,
} from "lucide-react";
import GithubDashboard from "./components/GitHubDashboard.jsx";
import {
  BuildInPublic,
  CurrentlyLearning,
  DeveloperTerminal,
  StartupJourney,
} from "./components/LearningAndBuilding.jsx";
import {
  githubProfileUrl,
  journeyStages,
  portfolioIdentity,
  skills as skillContent,
} from "./data/portfolioContent.js";
import { useGithubData } from "./hooks/useGithubData.js";

const navigationLinks = [
  ["Home", "#home", "home"],
  ["About", "#about", "about"],
  ["Skills", "#skills", "skills"],
  ["Projects", "#github", "github"],
  ["Journey", "#journey", "journey"],
  ["Contact", "#contact", "contact"],
];

const suggestedQuestions = [
  "Who is Prashant?",
  "What technologies does he use?",
  "What projects has he built?",
  "What are his interests?",
  "How can I contact him?",
];

const welcomeMessage = {
  role: "assistant",
  content:
    "Hi, I’m Ask Prashant AI. I can share what’s on this portfolio about Prashant’s interests, learning, and skills. What would you like to know?",
};

const skills = skillContent;

function SectionHeading({ eyebrow, title, copy }) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </div>
  );
}

function Header({ theme, setTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const sections = navigationLinks
      .map(([, , id]) => document.getElementById(id))
      .filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const active = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (active) setActiveSection(active.target.id);
      },
      {
        rootMargin: `-80px 0px -${Math.round(window.innerHeight * 0.3)}px 0px`,
        threshold: [0, 0.15, 0.35, 0.6],
      },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="site-header">
      <a className="wordmark" href="#home" aria-label="Prashant Saini, home">
        <span className="wordmark-mark">P<span>.</span></span>
        <span className="wordmark-name">PRASHANT SAINI</span>
      </a>
      <button
        className="mobile-menu-button icon-button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
      <nav className={`primary-nav${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
        {navigationLinks.map(([label, href, id]) => (
          <a
            key={href}
            href={href}
            aria-current={activeSection === id ? "location" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {label}
          </a>
        ))}
      </nav>
      <button
        className="theme-toggle icon-button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      >
        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero section-wrap" id="home">
      <div className="hero-copy">
        <p className="availability">
          <span className="status-dot" />
          <span>Open to internship opportunities and collaborations</span>
        </p>
        <h1 className="hero-title">Prashant Saini</h1>
        <h2 className="hero-role">Computer Science Student <span>|</span> Developer <span>|</span> Aspiring Founder</h2>
        <p className="hero-description">
          I&apos;m a Computer Science student interested in software development, AI/ML and entrepreneurship. I enjoy exploring ideas, understanding real-world problems and building practical solutions through technology.
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#github">View Projects</a>
          <a className="button button-quiet" href="#contact">Get in Touch</a>
        </div>
        <a className="hero-github-link" href={githubProfileUrl} target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight size={14} />
        </a>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="about-section section-wrap section-pad" id="about">
      <SectionHeading eyebrow="ABOUT" title="Curious about how things work." />
      <div className="about-content">
        <p className="about-lead">{portfolioIdentity.education}</p>
        <div className="about-body">
          <p>
            I&apos;m interested in software engineering, artificial intelligence and machine learning. I like exploring ideas, understanding practical problems, and learning by building.
          </p>
          <p>
            In the long term, I hope to build technology-driven startups that solve meaningful problems. For now, I&apos;m focused on developing my skills through study and hands-on projects.
          </p>
        </div>
      </div>
    </section>
  );
}

function Skills() {
  return (
    <section className="skills-section section-wrap section-pad" id="skills">
      <SectionHeading
        eyebrow="SKILLS"
        title="Tools and topics."
        copy="A current snapshot of what I’m practicing, developing, or exploring."
      />
      <div className="skills-grid">
        {skills.map(({ title, description, items }) => (
          <article className="skill-card" key={title}>
            <h3>{title}</h3>
            <p className="skill-description">{description}</p>
            <ul>
              {items.map(([name, status]) => (
                <li key={name}>
                  <span className="skill-name">{name}</span>
                  <span className={`skill-level ${status === "Developing" || status === "Exploring" ? "skill-level-soft" : ""}`}>
                    {status}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function Projects({ github }) {
  return <GithubDashboard data={github.data} loading={github.loading} error={github.error} onRetry={github.retry} />;
}

function Journey() {
  return (
    <section className="journey-section section-wrap section-pad" id="journey">
      <SectionHeading
        eyebrow="JOURNEY"
        title="From learning to building."
        copy="An ongoing path through computer science, programming, web development, Python, and AI/ML."
      />
      <div className="journey-list">
        {journeyStages.map((item) => (
          <article className="journey-item" key={item.title}>
            <div className="journey-copy">
              <span className="journey-status">{item.status}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BeyondCode() {
  const interests = [
    "Building startups",
    "Solving real-world problems",
    "Product development",
    "Business innovation",
    "Technology-driven entrepreneurship",
  ];
  return (
    <section className="beyond-section section-wrap section-pad" id="beyond">
      <div className="beyond-content">
        <span className="eyebrow">BEYOND CODE</span>
        <h2>Build useful things.</h2>
        <p className="beyond-copy">
          I&apos;m interested in product thinking, startup development, and practical problem-solving. My long-term goal is to build technology-driven startups that address real needs.
        </p>
        <ul className="interest-list">
          {interests.map((interest) => <li className="interest-item" key={interest}>{interest}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [state, setState] = useState({ status: "idle", message: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const sendingRef = useRef(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  }

  async function submit(event) {
    event.preventDefault();
    if (sendingRef.current) return;
    setState({ status: "sending", message: "" });
    setFieldErrors({});
    sendingRef.current = true;
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.fields) setFieldErrors(data.fields);
        throw new Error(data.error || "Your message could not be sent.");
      }
      setState({ status: "success", message: "Message sent. Thanks for reaching out." });
      setForm({ name: "", email: "", message: "" });
    } catch (error) {
      setState({ status: "error", message: error.message || "Unable to send right now. Please try again later." });
    } finally {
      sendingRef.current = false;
    }
  }

  return (
    <section className="contact-section section-wrap section-pad" id="contact">
      <div className="contact-layout">
        <div className="contact-intro">
          <span className="eyebrow">CONTACT</span>
          <h2>Get in touch.</h2>
          <p>
            I&apos;m open to internship opportunities and collaborations in software development, AI/ML, and technology.
          </p>
          <div className="contact-socials">
            <a href={githubProfileUrl} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <form className="contact-form" onSubmit={submit} noValidate>
            <h3>Send a message</h3>
            <label htmlFor="contact-name">Your name</label>
            <input id="contact-name" name="name" autoComplete="name" value={form.name} onChange={updateField} required maxLength={100} placeholder="What should I call you?" aria-invalid={Boolean(fieldErrors.name)} />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            <label htmlFor="contact-email">Email address</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} placeholder="Where can I reply?" aria-invalid={Boolean(fieldErrors.email)} />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            <label htmlFor="contact-message">Your message</label>
            <textarea id="contact-message" name="message" rows="4" value={form.message} onChange={updateField} required maxLength={4000} placeholder="A little context goes a long way..." aria-invalid={Boolean(fieldErrors.message)} />
            {fieldErrors.message && <span className="field-error">{fieldErrors.message}</span>}
            <button type="submit" className="button button-primary form-submit" disabled={state.status === "sending"}>
              {state.status === "sending" ? "Sending…" : "Send your message"}
              {state.status === "sending" ? <span className="button-spinner" /> : <Send size={15} />}
            </button>
            <div className={`form-status form-status-${state.status}`} aria-live="polite">
              {state.status === "success" && <Check size={14} />}
              {state.message}
            </div>
            <span className="form-privacy">Your details are used only to respond to your message.</span>
        </form>
      </div>
    </section>
  );
}

function Footer({ showTop }) {
  return (
    <footer className="site-footer">
      <div className="footer-main section-wrap">
        <div className="footer-identity">
          <a className="footer-brand" href="#home">PS<span>.</span></a>
          <p>Computer Science student<br />interested in software and AI/ML.</p>
        </div>
        <div className="footer-group">
          <span className="footer-label">EXPLORE</span>
          <div className="footer-links">
            {navigationLinks.slice(1).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </div>
        </div>
        <div className="footer-group">
          <span className="footer-label">ELSEWHERE</span>
          <div className="footer-socials">
            <a href={githubProfileUrl} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a>
          </div>
        </div>
      </div>
      <div className="footer-bottom section-wrap">
        <span>© {new Date().getFullYear()} PRASHANT SAINI</span>
        <span>MADE WITH CURIOSITY</span>
        <a href="#home" className="back-to-top" onClick={showTop}>
          Back to top <ArrowUp size={14} />
        </a>
      </div>
    </footer>
  );
}

function Chatbot({ open, onClose }) {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(eventOrPrompt) {
    if (typeof eventOrPrompt !== "string") eventOrPrompt.preventDefault();
    const content = (typeof eventOrPrompt === "string" ? eventOrPrompt : input).trim();
    if (!content || sending) return;
    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-9).map(({ role, content: text }) => ({ role, content: text })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The assistant couldn’t respond.");
      setMessages((current) => [...current, { role: "assistant", content: data.answer }]);
    } catch (requestError) {
      setError(requestError.message || "Unable to reach the assistant right now.");
    } finally {
      setSending(false);
    }
  }

  function clearConversation() {
    setMessages([welcomeMessage]);
    setInput("");
    setError("");
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="chat-panel"
          role="dialog"
          aria-modal="false"
          aria-label="Ask Prashant AI chat"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.2 }}
        >
          <div className="chat-header">
            <div className="chat-avatar">AI</div>
            <div className="chat-title">
              <strong>Ask Prashant AI</strong>
              <span>Portfolio information only</span>
            </div>
            <button className="icon-button chat-clear" onClick={clearConversation} aria-label="Clear conversation" title="Clear conversation" disabled={sending}><RotateCcw size={15} /></button>
            <button className="icon-button chat-close" onClick={onClose} aria-label="Close chat"><X size={18} /></button>
          </div>
          <div className="chat-context">
            This assistant only knows what Prashant has shared here. It won&apos;t guess at missing details.
          </div>
          {messages.length === 1 && !error && (
            <div className="chat-suggestions" aria-label="Suggested questions">
              {suggestedQuestions.map((question) => (
                <button key={question} type="button" onClick={() => sendMessage(question)} disabled={sending}>
                  {question}
                </button>
              ))}
            </div>
          )}
          <div className="chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`chat-message chat-${message.role}`} key={`${message.role}-${index}`}>
                {message.content}
              </div>
            ))}
            {sending && <div className="chat-message chat-assistant chat-thinking">Thinking…</div>}
            {error && <div className="chat-error" role="alert">{error}</div>}
            <div ref={bottomRef} />
          </div>
          <form className="chat-form" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="chat-input">Ask about Prashant</label>
            <input id="chat-input" value={input} onChange={(event) => setInput(event.target.value)} maxLength={1200} placeholder="Ask about skills, interests..." disabled={sending} />
            <button type="submit" aria-label="Send message" disabled={sending || !input.trim()}><ArrowRight size={17} /></button>
          </form>
          <span className="chat-footnote">AI can make mistakes. Please verify important details.</span>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("portfolio-theme") || "dark");
  const [chatOpen, setChatOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const github = useGithubData();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("portfolio-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 560);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <a className="skip-link" href="#main">Skip to content</a>
        <Header theme={theme} setTheme={setTheme} />
        <main id="main">
          <Hero />
          <About />
          <Skills />
          <CurrentlyLearning />
          <Projects github={github} />
          <Journey />
          <BuildInPublic />
          <BeyondCode />
          <StartupJourney />
          <DeveloperTerminal githubData={github.data} githubError={github.error} />
          <Contact />
        </main>
        <Footer showTop={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        {showTop && (
          <button
            className="back-to-top-floating"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
          >
            <ArrowUp size={17} />
          </button>
        )}
        <Chatbot open={chatOpen} onClose={() => setChatOpen(false)} />
        <button
          className={`chat-launcher${chatOpen ? " is-open" : ""}`}
          onClick={() => setChatOpen(!chatOpen)}
          aria-label={chatOpen ? "Close Ask Prashant AI" : "Open Ask Prashant AI"}
          aria-expanded={chatOpen}
        >
          {chatOpen ? <X size={20} /> : <MessageCircle size={20} />}
          {!chatOpen && <span>ASK PRASHANT AI</span>}
        </button>
      </div>
    </MotionConfig>
  );
}

export default App;
