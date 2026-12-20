import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import nodemailer from "nodemailer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildInPublicUpdates,
  githubUsername,
  learningAreas,
  portfolioIdentity,
  repositoryReviews,
  skills,
  startupIdeas,
} from "../src/data/portfolioContent.js";

const app = express();
const port = Number(process.env.PORT) || 3001;
const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https://avatars.githubusercontent.com"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
}));
app.use(express.json({ limit: "12kb" }));
app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a moment and try again." },
}));

const profileFacts = [
  `Name: ${portfolioIdentity.name}.`,
  `Education: ${portfolioIdentity.education}`,
  `Mission: ${portfolioIdentity.mission}`,
  `Opportunity: ${portfolioIdentity.opportunity}`,
  `Skills and current labels: ${skills.flatMap((group) => group.items.map(([name, status]) => `${name} (${status})`)).join(", ")}.`,
  `Current learning areas and labels: ${learningAreas.map(({ title, status }) => `${title} (${status})`).join(", ")}.`,
  `Reviewed public repositories: ${Object.entries(repositoryReviews).map(([name, review]) => `${name} (${review.category}): ${review.note}`).join("\n")}`,
  `Build-in-public updates: ${buildInPublicUpdates.length ? JSON.stringify(buildInPublicUpdates) : "No updates have been published."}`,
  `Startup concepts: ${startupIdeas.length ? JSON.stringify(startupIdeas) : "No startup concepts have been published."}`,
  "No completed project has been identified as a featured case study. Do not present learning exercises, experiments, forks, or starter repositories as finished products.",
  "His public GitHub events feed, when available, contains limited recent public activity only. An event does not establish that a pull request was merged or accepted, and the feed is not a contribution count.",
  "Do not invent dates, academic milestones, work experience, accomplishments, metrics, email addresses, or claims of expertise. Distinguish current interests and aspirations from completed experience.",
].join("\n");

const githubCacheDurationMs = 5 * 60 * 1000;
const githubCache = {
  data: null,
  expiresAt: 0,
  refreshing: null,
  retryAt: 0,
  retryMessage: "",
};

class GitHubRequestError extends Error {
  constructor(message, status = 502, retryAfterMs = 0) {
    super(message);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

async function fetchGitHubJson(endpoint) {
  let response;
  try {
    response = await fetch(`https://api.github.com${endpoint}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Prashant-Saini-Portfolio",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new GitHubRequestError("GitHub took too long to respond. Please try again shortly.", 504);
    }
    throw new GitHubRequestError("Could not connect to GitHub. Please try again shortly.", 502);
  }

  if (!response.ok) {
    if ((response.status === 403 || response.status === 429) && response.headers.get("x-ratelimit-remaining") === "0") {
      const reset = Number(response.headers.get("x-ratelimit-reset"));
      const retryAfterMs = reset ? Math.max(1000, reset * 1000 - Date.now()) : 60 * 1000;
      const waitMinutes = Math.max(1, Math.ceil(retryAfterMs / 60000));
      throw new GitHubRequestError(
        `GitHub's public API rate limit has been reached${waitMinutes ? `. Try again in about ${waitMinutes} minute${waitMinutes === 1 ? "" : "s"}` : ""}.`,
        429,
        retryAfterMs,
      );
    }
    if (response.status === 403 || response.status === 429) {
      const retryHeader = Number(response.headers.get("retry-after"));
      throw new GitHubRequestError(
        "GitHub temporarily declined the request. Please try again later.",
        429,
        retryHeader ? retryHeader * 1000 : 60 * 1000,
      );
    }
    throw new GitHubRequestError(`GitHub returned an error (${response.status}). Please try again later.`, 502);
  }

  return response.json();
}

async function fetchGitHubData() {
  const [profile, repositories, eventsResult] = await Promise.all([
    fetchGitHubJson(`/users/${githubUsername}`),
    fetchGitHubJson(`/users/${githubUsername}/repos?per_page=100&sort=updated`),
    fetchGitHubJson(`/users/${githubUsername}/events/public?per_page=30`)
      .then((events) => ({ events, error: "" }))
      .catch((error) => ({ events: [], error: error.message })),
  ]);
  if (!Array.isArray(repositories)) {
    throw new GitHubRequestError("GitHub returned an unexpected repository response.");
  }

  return {
    profile: {
      login: profile.login,
      avatarUrl: profile.avatar_url,
      url: profile.html_url,
      bio: profile.bio,
      publicRepos: profile.public_repos,
      followers: profile.followers,
      following: profile.following,
    },
    repositories: repositories.map((repository) => ({
      id: repository.id,
      name: repository.name,
      description: repository.description,
      url: repository.html_url,
      language: repository.language,
      createdAt: repository.created_at,
      updatedAt: repository.updated_at,
      pushedAt: repository.pushed_at,
      stars: repository.stargazers_count,
      forks: repository.forks_count,
      fork: repository.fork,
      archived: repository.archived,
      review: repositoryReviews[repository.name] || null,
    })),
    activity: {
      available: !eventsResult.error,
      error: eventsResult.error,
      events: eventsResult.events.map((event) => ({
        id: event.id,
        type: event.type,
        action: event.payload?.action || "",
        createdAt: event.created_at,
        repository: event.repo?.name || "",
        title: event.payload?.pull_request?.title || event.payload?.issue?.title || "",
        url: event.payload?.pull_request?.html_url || event.payload?.issue?.html_url || "",
      })),
    },
  };
}

async function getGitHubData() {
  if (githubCache.data && githubCache.expiresAt > Date.now()) {
    return { data: githubCache.data, error: "" };
  }
  if (githubCache.retryAt > Date.now()) {
    if (githubCache.data) return { data: githubCache.data, error: githubCache.retryMessage };
    throw new GitHubRequestError(githubCache.retryMessage, 429, githubCache.retryAt - Date.now());
  }
  if (githubCache.refreshing) return githubCache.refreshing;

  githubCache.refreshing = fetchGitHubData()
    .then((data) => {
      githubCache.data = data;
      githubCache.expiresAt = Date.now() + githubCacheDurationMs;
      githubCache.retryAt = 0;
      githubCache.retryMessage = "";
      return { data, error: "" };
    })
    .catch((error) => {
      if (error.status === 429) {
        githubCache.retryAt = Date.now() + Math.max(error.retryAfterMs || 0, 60 * 1000);
        githubCache.retryMessage = error.message;
      }
      if (githubCache.data) {
        githubCache.expiresAt = Date.now() + 60 * 1000;
        return { data: githubCache.data, error: error.message };
      }
      throw error;
    })
    .finally(() => {
      githubCache.refreshing = null;
    });

  return githubCache.refreshing;
}

app.get("/api/github", async (_req, res) => {
  try {
    const result = await getGitHubData();
    res.set("Cache-Control", "public, max-age=300");
    return res.json({ ...result.data, refreshError: result.error });
  } catch (error) {
    console.error("GitHub profile request failed:", error.message);
    return res.status(error.status || 502).json({ error: error.message || "GitHub data is temporarily unavailable." });
  }
});

function validateContact(body) {
  const fields = {};
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (name.length < 1 || name.length > 100) fields.name = "Enter a name between 1 and 100 characters.";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = "Enter a valid email address.";
  if (message.length < 10 || message.length > 4000) fields.message = "Enter a message between 10 and 4,000 characters.";
  return { fields, values: { name, email, message } };
}

app.post("/api/assistant", async (req, res) => {
  const { messages } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 9) {
    return res.status(400).json({ error: "Send between 1 and 9 messages." });
  }
  const validMessages = messages.every((message) =>
    message &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= 1200
  );
  if (!validMessages || messages[messages.length - 1]?.role !== "user") {
    return res.status(400).json({ error: "The conversation contains an invalid message." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      error: "Ask Prashant AI is not configured yet. The site owner needs to add OPENAI_API_KEY on the server.",
    });
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    let githubFacts = "Live GitHub profile details are currently unavailable. Use the reviewed repository facts above and do not guess live statistics or activity.";
    try {
      const githubData = await getGitHubData();
      const repositorySummary = githubData.data.repositories
        .map((repository) => `${repository.name} (${repository.language || "language not reported"}, ${repository.review?.category || "unreviewed"}${repository.review?.note ? `: ${repository.review.note}` : ""})`)
        .join("\n");
      const activitySummary = githubData.data.activity.available
        ? githubData.data.activity.events.map((event) =>
          `${event.type}${event.action ? ` (${event.action})` : ""}: ${event.repository}${event.title ? ` — ${event.title}` : ""} on ${event.createdAt}. This is a public event, not proof of a merged contribution.`,
        ).join("\n") || "No recent events were returned by the public feed."
        : `The public events feed is unavailable: ${githubData.data.activity.error}`;
      githubFacts = [
        `Live public GitHub profile for @${githubData.data.profile.login}: ${githubData.data.profile.publicRepos} public repositories, ${githubData.data.profile.followers} followers, ${githubData.data.profile.following} following.`,
        "Repository details reviewed from GitHub:",
        repositorySummary,
        "Recent public events (limited feed; not a contribution count):",
        activitySummary,
      ].join("\n");
    } catch (error) {
      console.error("Could not load live GitHub context for assistant:", error.message);
    }
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      max_tokens: 350,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: `You are Ask Prashant AI, a concise and friendly portfolio assistant. Answer questions only from the verified profile facts and live GitHub information below. Never invent or infer skills, proficiency, projects, achievements, dates, experience, or personal details. Clearly state when the portfolio does not provide an answer. Distinguish learning interests and aspirations from completed experience. Open pull requests are not merged achievements. Public event activity is not a contribution count. If asked unrelated questions, politely redirect to Prashant's portfolio. Keep answers recruiter-friendly and transparent.\n\nVERIFIED PORTFOLIO FACTS:\n${profileFacts}\n\nLIVE PUBLIC GITHUB DATA:\n${githubFacts}`,
        },
        ...messages.map(({ role, content }) => ({ role, content: content.trim() })),
      ],
    });
    const answer = completion.choices[0]?.message?.content?.trim();
    if (!answer) {
      return res.status(502).json({ error: "The assistant returned an empty response. Please try again." });
    }
    return res.json({ answer });
  } catch (error) {
    console.error("Assistant request failed:", error.message);
    return res.status(502).json({ error: "The assistant is temporarily unavailable. Please try again shortly." });
  }
});

app.post("/api/contact", async (req, res) => {
  const { fields, values } = validateContact(req.body);
  if (Object.keys(fields).length) {
    return res.status(400).json({ error: "Please correct the highlighted fields.", fields });
  }
  const requiredMailSettings = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "CONTACT_TO"];
  const missingSettings = requiredMailSettings.filter((key) => !process.env[key]);
  if (missingSettings.length) {
    return res.status(503).json({
      error: "The contact form is not configured yet. Please try again later; no message was sent.",
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: `"Portfolio contact" <${process.env.SMTP_USER}>`,
      to: process.env.CONTACT_TO,
      replyTo: values.email,
      subject: "New portfolio contact message",
      text: `Name: ${values.name}\nEmail: ${values.email}\n\n${values.message}`,
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Contact message delivery failed:", error.message);
    return res.status(502).json({ error: "Your message could not be delivered. Please try again later." });
  }
});

if (isProduction) {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.resolve(root, "../dist");
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(port, () => {
  console.log(`Portfolio API listening on port ${port}`);
});
