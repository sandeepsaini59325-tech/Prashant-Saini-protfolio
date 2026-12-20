import { useEffect, useRef, useState } from "react";
import {
  buildInPublicUpdates,
  githubProfileUrl,
  journeyStages,
  learningAreas,
  portfolioIdentity,
  repositoryReviews,
  skills as portfolioSkills,
  startupIdeas,
  startupJourney,
} from "../data/portfolioContent.js";

export function CurrentlyLearning() {
  return (
    <section className="learning-section section-wrap section-pad" id="learning">
      <div className="section-heading">
        <span className="eyebrow">CURRENT FOCUS</span>
        <h2>Currently learning.</h2>
        <p>These are active learning areas, not proficiency claims.</p>
      </div>
      <ul className="learning-area-list">
        {learningAreas.map((area) => (
          <li key={area.title}>
            <div>
              <h3>{area.title}</h3>
              <p>{area.detail}</p>
            </div>
            <span>{area.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BuildInPublic() {
  if (!buildInPublicUpdates.length) return null;

  return (
    <section className="build-section section-wrap section-pad" id="build-in-public">
      <div className="section-heading">
        <span className="eyebrow">BUILD IN PUBLIC</span>
        <h2>Notes from the work.</h2>
      </div>
      <div className="build-updates">
        {buildInPublicUpdates.map((update, index) => (
          <article className="build-update" key={`${update.title}-${index}`}>
            <h3>{update.title}</h3>
            <p>{update.description}</p>
            <div>
              <span>{update.type || "Update"}</span>
              {update.date && <time dateTime={update.date}>{update.date}</time>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function StartupJourney() {
  return (
    <section className="startup-section section-wrap section-pad" id="startup-journey">
      <div className="section-heading">
        <span className="eyebrow">ENTREPRENEURSHIP</span>
        <h2>From problem to product.</h2>
        <p>I want to learn how to build products and businesses around meaningful problems. This is an interest, not a claim of startup experience.</p>
      </div>
      <ol className="startup-steps">
        {startupJourney.map((stage, index) => (
          <li key={stage}><span>{String(index + 1).padStart(2, "0")}</span>{stage}</li>
        ))}
      </ol>
      {startupIdeas.length > 0 && (
        <div className="startup-ideas">
          <h3>Startup ideas</h3>
          <ul>{startupIdeas.map((idea, index) => <li key={`${idea.title}-${index}`}><strong>{idea.title}</strong><span>{idea.description}</span></li>)}</ul>
        </div>
      )}
    </section>
  );
}

function getCommandOutput(command, githubData, githubError) {
  const repositories = githubData?.repositories || [];
  switch (command) {
    case "about":
      return [portfolioIdentity.education, portfolioIdentity.mission];
    case "skills":
      return portfolioSkills.flatMap((category) => category.items.map(([name, status]) => `${name} — ${status}`));
    case "projects": {
      const getNames = (category) => githubData
        ? repositories.filter((repo) => repo.review?.category === category).map((repo) => repo.name)
        : Object.entries(repositoryReviews).filter(([, review]) => review.category === category).map(([name]) => name);
      return [
        ...(githubError ? [`Live GitHub metadata unavailable: ${githubError}`] : []),
        "Featured case studies: none yet.",
        `Learning: ${getNames("learning").join(", ") || "none returned"}.`,
        `Experiments: ${getNames("experiment").join(", ") || "none returned"}.`,
        `Incomplete: ${getNames("incomplete").join(", ") || "none returned"}.`,
      ];
    }
    case "github":
      if (!githubData) return [
        githubError || "Live public GitHub data is unavailable.",
        `Profile: ${githubProfileUrl}`,
        "Live profile statistics are not shown while the API is unavailable.",
      ];
      return [
        `Profile: @${githubData.profile.login} (${githubData.profile.url})`,
        `${githubData.profile.publicRepos} public repositories · ${githubData.profile.followers} followers · ${githubData.profile.following} following.`,
        githubData.activity.available
          ? `${githubData.activity.events.length} recent public events. This is not a contribution count.`
          : `Public events unavailable: ${githubData.activity.error}`,
      ];
    case "journey":
      return journeyStages.map((stage) => `${stage.title} — ${stage.status}.`);
    case "contact":
      return ["Use the contact form at #contact for internship and collaboration enquiries.", "No public email address has been supplied."];
    default:
      return [];
  }
}

export function DeveloperTerminal({ githubData, githubError }) {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState([]);
  const outputRef = useRef(null);
  const commands = ["help", "about", "skills", "projects", "github", "journey", "contact", "clear"];

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: "smooth" });
  }, [history]);

  function runCommand(value = input) {
    const command = value.trim().toLowerCase();
    setInput("");
    if (!command) return;
    if (command === "clear") {
      setHistory([]);
      return;
    }
    if (!commands.includes(command)) {
      setHistory((current) => [...current, { command, output: ["Unknown command. Type help to see the available commands."] }]);
      return;
    }
    const output = command === "help"
      ? ["Available commands:", ...commands, "Commands read portfolio information only; they do not execute shell commands."]
      : getCommandOutput(command, githubData, githubError);
    setHistory((current) => [...current, { command, output }]);
  }

  return (
    <section className="terminal-section section-wrap section-pad" id="terminal">
      <div className="section-heading">
        <span className="eyebrow">INTERACTIVE</span>
        <h2>Portfolio terminal.</h2>
        <p>A read-only way to explore portfolio information.</p>
      </div>
      <div className="terminal-window">
        <div className="terminal-titlebar">
          <span>Commands</span>
          <button type="button" onClick={() => setHistory([])} disabled={!history.length}>Clear</button>
        </div>
        <div className="terminal-output" ref={outputRef} aria-live="polite">
          <p className="terminal-welcome">Type <code>help</code> to get started.</p>
          {history.map((entry, index) => (
            <div className="terminal-entry" key={`${entry.command}-${index}`}>
              <p><span>&gt;</span> {entry.command}</p>
              <div>{entry.output.map((line, lineIndex) => <p key={`${lineIndex}-${line}`}>{line}</p>)}</div>
            </div>
          ))}
        </div>
        <form className="terminal-form" onSubmit={(event) => { event.preventDefault(); runCommand(); }}>
          <label htmlFor="terminal-command">&gt;</label>
          <input
            id="terminal-command"
            aria-label="Terminal command"
            autoComplete="off"
            spellCheck="false"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type a command"
          />
          <button type="submit" aria-label="Run command">Run</button>
        </form>
        <p className="terminal-command-list">Available: {commands.join(" · ")}</p>
      </div>
    </section>
  );
}
