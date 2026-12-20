import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { githubProfileUrl, portfolioIdentity, repositoryReviews } from "../data/portfolioContent.js";

const filters = [
  ["featured", "Featured"],
  ["learning", "Learning"],
  ["experiment", "Experiments"],
  ["incomplete", "Archived / incomplete"],
];

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(date);
}

function getActivityLabel(event) {
  if (event.type === "PullRequestEvent") {
    if (event.action === "opened") return "Opened a pull request";
    if (event.action === "closed") return "Closed a pull request";
    return "Updated a pull request";
  }
  if (event.type === "PushEvent") return "Pushed changes";
  if (event.type === "CreateEvent") return "Created a branch or repository";
  if (event.type === "ForkEvent") return "Forked a repository";
  if (event.type === "IssuesEvent") return "Updated an issue";
  if (event.type === "WatchEvent") return "Starred a repository";
  return event.type?.replace(/Event$/, "").replace(/([a-z])([A-Z])/g, "$1 $2") || "Public repository activity";
}

function ActivityCalendar({ activity }) {
  const days = useMemo(() => {
    const counts = new Map();
    activity.events.forEach((event) => {
      const day = event.createdAt?.slice(0, 10);
      if (day) counts.set(day, (counts.get(day) || 0) + 1);
    });

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setUTCDate(today.getUTCDate() - 89);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());
    const result = [];
    for (const date = new Date(start); date <= today; date.setUTCDate(date.getUTCDate() + 1)) {
      const key = date.toISOString().slice(0, 10);
      result.push({ date: key, count: counts.get(key) || 0 });
    }
    return result;
  }, [activity.events]);

  return (
    <div className="github-calendar-panel">
      <div className="github-calendar-heading">
        <div>
          <span className="eyebrow">PUBLIC ACTIVITY</span>
          <h3>Recent public activity.</h3>
        </div>
        <span className="calendar-window">LAST 90 DAYS</span>
      </div>
      {activity.available ? (
        <>
          <div className="activity-calendar" role="img" aria-label="Calendar of public GitHub events in the last 90 days; this is not a contribution count.">
            {days.map(({ date, count }) => (
              <span
                key={date}
                className={`activity-day${count ? ` activity-level-${Math.min(count, 4)}` : ""}`}
                title={`${date}: ${count} public ${count === 1 ? "event" : "events"}`}
              />
            ))}
          </div>
          <div className="calendar-footer">
            <span>{activity.events.length} recent public {activity.events.length === 1 ? "event" : "events"} returned by GitHub</span>
            <span className="calendar-legend"><span>Fewer</span><i /><i /><i /><i /><span>More</span></span>
          </div>
          <p className="calendar-disclaimer">
            Based on GitHub&apos;s limited public events feed. This is not a contribution calendar or a contribution count.
          </p>
          <div className="recent-activity-list">
            <span className="eyebrow">RECENT PUBLIC EVENTS</span>
            {activity.events.length ? activity.events.slice(0, 5).map((event) => (
              <article className="recent-activity-item" key={event.id}>
                <div>
                  <strong>{getActivityLabel(event)}</strong>
                  <span>{event.repository}</span>
                  {event.title && (
                    event.url
                      ? <a href={event.url} target="_blank" rel="noreferrer">{event.title}<ArrowUpRight size={12} /></a>
                      : <small>{event.title}</small>
                  )}
                </div>
                <time dateTime={event.createdAt}>{formatDate(event.createdAt)}</time>
              </article>
            )) : (
              <p className="no-activity-note">GitHub returned no recent public events. This does not indicate zero contributions.</p>
            )}
          </div>
        </>
      ) : (
        <div className="github-calendar-unavailable" role="status">
          <span>{activity.error || "Public event data is unavailable; this is not a zero-contribution result."}</span>
        </div>
      )}
    </div>
  );
}

function RepositoryCard({ repository }) {
  const review = repository.review || {};
  const category = repository.archived ? "archived" : (review.category || "unreviewed");
  const categoryLabel = {
    featured: "Featured",
    learning: "Learning",
    experiment: "Experiment",
    incomplete: "Incomplete",
    archived: "Archived",
    unreviewed: "Needs review",
  }[category] || "Needs review";
  const description = repository.description || "No description published on GitHub.";
  const language = repository.language || review.languages?.join(" · ") || "Language not reported";

  return (
    <article className="github-repo-card">
      <div className="repo-card-top">
        <span className={`repo-category repo-category-${category}`}>{categoryLabel}</span>
        <span className="repo-card-stats">{repository.stars} stars{repository.fork ? " · Fork" : ""}</span>
      </div>
      <h3>
        <a href={repository.url} target="_blank" rel="noreferrer">
          {repository.name}<ArrowUpRight size={14} />
        </a>
      </h3>
      <p className="repo-description">{description}</p>
      {review.note && <p className="repo-review-note">{review.note}</p>}
      <div className="repo-card-footer">
        <span className="repo-language">{language}</span>
        <span className="repo-dates">
          <span>Created {formatDate(repository.createdAt)}</span>
          <span>Updated {formatDate(repository.updatedAt)}</span>
        </span>
      </div>
    </article>
  );
}

function RepositorySkeleton() {
  return (
    <div className="github-repo-skeleton" aria-hidden="true">
      <span /><span /><span /><span />
    </div>
  );
}

function ReviewedRepositoriesFallback() {
  const entries = Object.entries(repositoryReviews);
  const categoryLabels = { learning: "Learning", experiment: "Experiment", incomplete: "Incomplete" };
  return (
    <div className="reviewed-repositories-fallback">
      <div>
        <span className="eyebrow">PREVIOUSLY REVIEWED PUBLIC REPOSITORIES</span>
        <p>Repository notes remain available, but live profile statistics, languages, and dates are not shown while GitHub is rate-limiting requests.</p>
      </div>
      <div className="reviewed-repositories-list">
        {entries.map(([name, review]) => (
          <a href={`${githubProfileUrl}/${name}`} target="_blank" rel="noreferrer" key={name}>
            <span className={`repo-category repo-category-${review.category}`}>{categoryLabels[review.category] || "Reviewed"}</span>
            <strong>{name}</strong>
            <small>{review.note}</small>
            <ArrowUpRight size={14} />
          </a>
        ))}
      </div>
    </div>
  );
}

function GithubDashboard({ data, loading, error, onRetry }) {
  const [activeFilter, setActiveFilter] = useState("featured");
  const repositories = data?.repositories || [];
  const filteredRepositories = repositories.filter((repository) => {
    const category = repository.archived ? "incomplete" : (repository.review?.category || "unreviewed");
    if (activeFilter === "incomplete") return category === "incomplete" || category === "unreviewed";
    return category === activeFilter;
  });
  const stats = data
    ? [
      { label: "Public repositories", value: data.profile.publicRepos },
      { label: "Stars", value: data.repositories.reduce((total, repo) => total + repo.stars, 0) },
      { label: "Followers", value: data.profile.followers },
    ]
    : [];
  const activity = data?.activity || { available: false, error: "", events: [] };

  return (
    <section className="github-section section-wrap section-pad" id="github">
      <div className="github-section-intro">
        <div>
          <span className="eyebrow">GITHUB</span>
          <h2>Repositories and activity.</h2>
          <p>
            Live repository details and recent public events from GitHub.
          </p>
        </div>
        <a className="github-profile-link" href={githubProfileUrl} target="_blank" rel="noreferrer">
          View profile <ArrowUpRight size={15} />
        </a>
      </div>

      {loading && !data ? (
        <div className="github-loading" aria-label="Loading GitHub profile">
          <div className="github-profile-skeleton" />
          <div className="github-stat-skeletons"><RepositorySkeleton /><RepositorySkeleton /><RepositorySkeleton /></div>
          <div className="github-repo-grid">{[0, 1, 2].map((item) => <RepositorySkeleton key={item} />)}</div>
        </div>
      ) : error && !data ? (
        <>
          <div className="github-error" role="alert">
            <div><strong>GitHub data couldn&apos;t load.</strong><p>{error}</p></div>
            <button type="button" onClick={onRetry}>Try again</button>
          </div>
          <ReviewedRepositoriesFallback />
        </>
      ) : data ? (
        <>
          <div className="github-profile-card">
            <div className="github-profile-person">
              <img src={data.profile.avatarUrl} alt={`${portfolioIdentity.name} GitHub profile`} width="58" height="58" loading="lazy" />
              <div>
                <strong>{portfolioIdentity.name}</strong>
                <span>@{data.profile.login}</span>
              </div>
            </div>
            <p>{data.profile.bio || "Computer Science student exploring software, AI/ML, and technology-driven entrepreneurship."}</p>
            <a href={data.profile.url} target="_blank" rel="noreferrer" aria-label="Open GitHub profile">
              <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="github-stats-grid">
            {stats.map(({ label, value }) => (
              <div className="github-stat-card" key={label}>
                <span>{label}</span>
                <strong>{value.toLocaleString()}</strong>
                <small>Live public profile data</small>
              </div>
            ))}
          </div>

          <ActivityCalendar activity={activity} />
          <div className="github-repositories">
            <div className="github-repositories-heading">
              <div>
                <span className="eyebrow">REPOSITORY REVIEW</span>
                <h3>Projects & practice.</h3>
              </div>
              <span className="repo-result-count">{data.profile.publicRepos} public repositories</span>
            </div>
            <div className="repo-filter-list" role="tablist" aria-label="Filter repositories by category">
              {filters.map(([value, label]) => {
                const count = value === "featured"
                  ? repositories.filter((repo) => repo.review?.category === "featured").length
                  : repositories.filter((repo) => {
                    const category = repo.archived ? "incomplete" : (repo.review?.category || "unreviewed");
                    return value === "incomplete"
                      ? category === "incomplete" || category === "unreviewed"
                      : category === value;
                  }).length;
                return (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={activeFilter === value}
                    className={activeFilter === value ? "is-active" : ""}
                    onClick={() => setActiveFilter(value)}
                  >
                    {label}<span>{count}</span>
                  </button>
                );
              })}
            </div>
            {loading && (
              <p className="github-refresh-note" role="status">Refreshing GitHub data…</p>
            )}
            {error && (
              <p className="github-refresh-note github-refresh-error" role="status">
                Could not refresh GitHub; showing the last loaded data. <button type="button" onClick={onRetry}>Retry</button>
              </p>
            )}
            {data.refreshError && !loading && (
              <p className="github-refresh-note github-refresh-error" role="status">
                Showing cached GitHub data; refresh failed: {data.refreshError}
              </p>
            )}
            {filteredRepositories.length ? (
              <div className="github-repo-grid">
                {filteredRepositories.map((repository) => <RepositoryCard key={repository.id} repository={repository} />)}
              </div>
            ) : (
              <div className="github-empty-state">
                <strong>{activeFilter === "featured" ? "No featured case studies yet." : "No repositories in this category."}</strong>
                <p>
                  {activeFilter === "featured"
                    ? "The reviewed public repositories are learning exercises, an experiment, or starter repositories—not finished projects to present as production work."
                    : "This list reflects the repositories GitHub returned for the selected category."}
                </p>
              </div>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}

export default GithubDashboard;
