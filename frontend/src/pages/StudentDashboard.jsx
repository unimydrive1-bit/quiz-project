import React, { useEffect, useState } from "react";
import LayoutShell from "../components/LayoutShell";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { fetchAssignedQuizzes } from "../api/quizzes";

export default function StudentDashboard() {
  const { user } = useAuth();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load quizzes assigned to the student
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
        <h1 className="text-2xl font-bold text-slate-800">Welcome, {user?.username}</h1>
        <p className="text-sm text-slate-500">Here are the quizzes assigned to you.</p>
      </div>

      {/* Loading State */}
      {loading ? (
        <p className="text-sm text-slate-500">Loading quizzes...</p>
      ) : quizzes.length === 0 ? (
        <p className="text-sm text-slate-500">No quizzes have been assigned to you yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {quizzes.map((q) => {
            const attemptsTaken = q.attempts_taken ?? 0;
            const maxAttempts = q.max_attempts; // null = unlimited
            const attemptsLabel =
              maxAttempts === null ? `${attemptsTaken} / ∞` : `${attemptsTaken} / ${maxAttempts}`;

            const scoreLabel =
              q.last_score !== null && q.last_score !== undefined
                ? `Score: ${q.last_score}%`
                : "Not attempted yet";

            const canAttempt = q.can_attempt ?? true; // backend tells us if attempts remain

            return (
              <div
                key={q.id}
                className="bg-white shadow rounded-lg p-4 hover:shadow-md transition relative"
              >
                {/* Completed Badge */}
                {q.is_completed && (
                  <span className="absolute top-3 right-3 text-[11px] px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    Completed
                  </span>
                )}

                <h2 className="text-lg font-semibold text-slate-800">{q.title}</h2>
                <p className="text-sm text-slate-500 mt-1">{q.description || "No description"}</p>

                <p className="text-xs text-slate-400 mt-2">
                  ⏱ Time Limit:{" "}
                  {q.time_limit_seconds
                    ? `${Math.round(q.time_limit_seconds / 60)} minutes`
                    : "No limit"}
                </p>

                <p className="text-xs text-slate-400">🔁 Attempts: {attemptsLabel}</p>

                <p className="text-xs text-slate-400 mb-3">📊 {scoreLabel}</p>

                {/* Action Button */}
                {canAttempt ? (
                  <Link
                    to={`/quiz/${q.id}/start`}   
                    className="block text-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                  >
                    {attemptsTaken > 0 ? "Retake Quiz" : "Start Quiz"}
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full px-4 py-2 bg-slate-200 text-slate-500 rounded-lg text-sm cursor-not-allowed"
                  >
                    Attempts Exhausted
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
