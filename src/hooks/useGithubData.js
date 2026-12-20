import { useCallback, useEffect, useState } from "react";

export function useGithubData() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: "", loading: true });

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: "" }));

    fetch("/api/github", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "GitHub data is unavailable.");
        return data;
      })
      .then((data) => setState({ data, error: "", loading: false }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setState((current) => ({
            ...current,
            error: error.message || "GitHub data is unavailable.",
            loading: false,
          }));
        }
      });

    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  return { ...state, retry };
}
