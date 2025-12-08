import React, { useEffect, useState } from "react";
import LayoutShell from "../components/LayoutShell";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { fetchAssignedQuizzes } from "../api/quizzes";

export default function StudentDashboard() {
  const { user } = useAuth();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchAssignedQuizzes();
        setQuizzes(res.data);
      } catch (err) {
        console.error("Failed to load assigned quizzes", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <LayoutShell title="Student Dashboard">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome, {user?.username}
        </h1>
        <p className="text-sm text-slate-500">
          These are the quizzes that have been assigned to you.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading quizzes...</p>
      ) : quizzes.length === 0 ? (
        <p className="text-sm text-slate-500">
          No quizzes have been assigned to you yet.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {quizzes.map((q) => {
            const attemptsTaken = q.attempts_taken ?? 0;
            const maxAttempts = q.max_attempts; // null = unlimited
            const attemptsLabel =
              maxAttempts === null
                ? `${attemptsTaken} / unlimited`
                : `${attemptsTaken} / ${maxAttempts}`;

            const bestScore = q.best_score;
            const scoreLabel =
              bestScore !== null && bestScore !== undefined
                ? `Best score: ${bestScore}%`
                : "No finished attempts yet";

            const canAttempt = q.can_attempt ?? true;
            const isCompleted = q.is_completed ?? false;

            return (
              <div
                key={q.id}
                className="bg-white shadow rounded-lg p-4 hover:shadow-md transition relative"
              >
                {isCompleted && (
                  <span className="absolute top-3 right-3 text-[11px] px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    Completed
                  </span>
                )}

                <h2 className="text-lg font-semibold text-slate-800">
                  {q.title}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {q.description || "No description"}
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  Time limit:{" "}
                  {q.time_limit_seconds
                    ? `${Math.round(q.time_limit_seconds / 60)} minutes`
                    : "No limit"}
                </p>

                <p className="text-xs text-slate-500">
                  Attempts: {attemptsLabel}
                </p>

                <p className="text-xs text-slate-500 mb-3">{scoreLabel}</p>

                {canAttempt ? (
                  <Link
                    to={`/quiz/${q.id}/start`}
                    className="block text-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                  >
                    {attemptsTaken > 0 ? "Retake quiz" : "Start quiz"}
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full px-4 py-2 bg-slate-200 text-slate-500 rounded-lg text-sm cursor-not-allowed"
                  >
                    Attempts exhausted
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </LayoutShell>
  );
}
