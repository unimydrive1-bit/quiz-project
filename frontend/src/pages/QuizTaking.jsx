import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LayoutShell from "../components/LayoutShell";
import { fetchQuiz, startQuizAttempt } from "../api/quizzes";
import {
  fetchAttempt,
  submitAnswer,
  finishAttempt,
  reviewWrongAnswers,
} from "../api/attempts";

export default function QuizTaking() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState(null);

  // ⭐ short-answer text state
  const [shortAnswers, setShortAnswers] = useState({});

  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const [result, setResult] = useState(null);
  const [wrongSummary, setWrongSummary] = useState([]);

  const [reviewItems, setReviewItems] = useState([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewChoiceId, setReviewChoiceId] = useState(null);

  const [initialTime, setInitialTime] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);

  // Load quiz definition
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchQuiz(quizId);
        setQuiz(res.data);
      } catch (err) {
        console.error("Failed to load quiz", err);
      } finally {
        setLoadingQuiz(false);
      }
    };
    load();
  }, [quizId]);

  // Keep attempt refreshed
  useEffect(() => {
    if (!attempt?.id) return;

    const loadAttempt = async () => {
      try {
        const res = await fetchAttempt(attempt.id);
        setAttempt(res.data);

        if (res.data.time_limit_seconds && initialTime == null) {
          setInitialTime(res.data.time_limit_seconds);
          setTimeLeft(res.data.time_limit_seconds);
        }
      } catch (err) {
        console.error("Failed to refresh attempt", err);
      }
    };

    loadAttempt();
  }, [attempt?.id]);

  const questions = useMemo(
    () => attempt?.quiz?.questions || quiz?.questions || [],
    [attempt, quiz]
  );
  const currentQuestion = questions[currentIndex] || null;

  // Pre-fill MCQ selected choice
  useEffect(() => {
    if (!attempt || !currentQuestion) {
      setSelectedChoiceId(null);
      return;
    }
    const existing = (attempt.answers || []).find(
      (a) => a.question === currentQuestion.id && a.selected_choice
    );
    setSelectedChoiceId(existing ? existing.selected_choice : null);
  }, [attempt, currentQuestion?.id]);

  // Timer
  useEffect(() => {
    if (!initialTime || timeLeft === null) return;
    if (timeLeft <= 0) {
      if (attempt && !result && !finishing) {
        handleFinish();
      }
      return;
    }

    const id = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(id);
  }, [initialTime, timeLeft, attempt?.id, result, finishing]);

  const percentLeft = useMemo(() => {
    if (!initialTime || timeLeft === null) return 0;
    return Math.max(0, Math.min(100, (timeLeft / initialTime) * 100));
  }, [initialTime, timeLeft]);

  const timerBarClass = useMemo(() => {
    if (!initialTime || timeLeft === null) return "bg-slate-400";
    const fraction = timeLeft / initialTime;
    if (fraction > 2 / 3) return "bg-green-600";
    if (fraction > 1 / 3) return "bg-orange-500";
    return "bg-red-600";
  }, [initialTime, timeLeft]);

  const timerLabel = useMemo(() => {
    if (timeLeft === null) return "";
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")} left`;
  }, [timeLeft]);

  const handleStart = async () => {
    setStarting(true);
    try {
      const res = await startQuizAttempt(quizId);
      setAttempt(res.data);

      if (res.data.time_limit_seconds) {
        setInitialTime(res.data.time_limit_seconds);
        setTimeLeft(res.data.time_limit_seconds);
      }

      setCurrentIndex(0);
      setSelectedChoiceId(null);
      setShortAnswers({});
      setResult(null);
      setIsReviewing(false);
      setWrongSummary([]);
    } catch (err) {
      alert(
        err?.response?.data?.detail ||
          "Could not start this quiz. You may have reached the attempt limit."
      );
    } finally {
      setStarting(false);
    }
  };

  // ⭐ Submit short answer to backend
  const submitShortAnswer = async () => {
    if (!currentQuestion || currentQuestion.qtype !== "short") return;

    const text = shortAnswers[currentQuestion.id] || "";

    try {
      await submitAnswer(attempt.id, {
        question: currentQuestion.id,
        short_answer_text: text,
      });

      const res = await fetchAttempt(attempt.id);
      setAttempt(res.data);
    } catch (err) {
      console.error("Failed to submit short answer", err);
    }
  };

  // MCQ click handler
  const handleAnswerClick = async (choiceId) => {
    if (!attempt || !currentQuestion || submitting || isReviewing) return;

    if (currentQuestion.qtype === "short") return; // ignore clicks

    setSelectedChoiceId(choiceId);
    setSubmitting(true);

    try {
      await submitAnswer(attempt.id, {
        question: currentQuestion.id,
        selected_choice: choiceId,
      });

      const res = await fetchAttempt(attempt.id);
      setAttempt(res.data);
    } catch (err) {
      alert("Failed to submit answer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    // save short answer if needed
    if (currentQuestion.qtype === "short") {
      await submitShortAnswer();
    }

    if (currentIndex < questions.length - 1) {
      setCurrentIndex((idx) => idx + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((idx) => idx - 1);
    }
  };

  const handleFinish = async () => {
    if (!attempt || finishing) return;

    if (currentQuestion.qtype === "short") {
      await submitShortAnswer();
    }

    setFinishing(true);
    try {
      const res = await finishAttempt(attempt.id);
      setResult(res.data);

      try {
        const wrongRes = await reviewWrongAnswers(attempt.id);
        setWrongSummary(wrongRes.data || []);
      } catch {
        setWrongSummary([]);
      }
    } catch {
      alert("Failed to finish attempt");
    } finally {
      setFinishing(false);
    }
  };

  // Review mode
  const handleStartReview = async () => {
    if (!attempt) {
      navigate("/student");
      return;
    }

    try {
      const res = await reviewWrongAnswers(attempt.id);
      setReviewItems(res.data || []);
      setReviewIndex(0);
      setReviewChoiceId(null);
      setIsReviewing(true);
    } catch {
      navigate("/student");
    }
  };

  const handleReviewNext = () => {
    if (reviewIndex < reviewItems.length - 1) {
      setReviewIndex((idx) => idx + 1);
      setReviewChoiceId(null);
    } else {
      navigate("/student");
    }
  };

  const handleBackToDashboard = () => {
    navigate("/student");
  };

  const currentReview = isReviewing ? reviewItems[reviewIndex] : null;
  const reviewQuestion =
    isReviewing && currentReview
      ? (quiz?.questions || []).find((q) => q.id === currentReview.question)
      : null;
  const reviewChoices = reviewQuestion?.choices || [];

  // UI: Loading
  if (loadingQuiz)
    return (
      <LayoutShell title="Quiz">
        <p className="text-sm text-slate-500">Loading quiz...</p>
      </LayoutShell>
    );

  // UI: Quiz not found
  if (!quiz)
    return (
      <LayoutShell title="Quiz">
        <p className="text-sm text-red-600">
          Quiz not found or failed to load.
        </p>
      </LayoutShell>
    );

  // ==========================
  // UI: Review mode
  // ==========================
  if (isReviewing) {
    const indexLabel =
      reviewItems.length > 0
        ? `Question ${reviewIndex + 1} of ${reviewItems.length}`
        : "No wrong questions to review";

    return (
      <LayoutShell title={quiz.title}>
        <div className="max-w-2xl mx-auto bg-white shadow rounded-lg p-6">
          <h1 className="text-xl font-semibold mb-1">Revision mode</h1>
          <p className="text-sm text-slate-600 mb-4">
            You are reviewing only the questions you answered incorrectly.
          </p>

          <p className="text-xs text-slate-500 mb-2">{indexLabel}</p>

          {reviewQuestion ? (
            <>
              <h2 className="font-medium mb-3 text-slate-800">
                {reviewQuestion.text}
              </h2>
              
              {/* SHORT ANSWER REVISION (INPUT ONLY) */}
              {reviewQuestion?.qtype === "short" && (
                <div className="mt-4">
                  <input
                    type="text"
                    className="w-full border rounded px-3 py-2 text-sm"
                    placeholder="Type your answer..."
                    value={reviewChoiceId || ""}
                    onChange={(e) => setReviewChoiceId(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-2">
                {reviewChoices.map((choice) => {
                  const isSelected = reviewChoiceId === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => setReviewChoiceId(choice.id)}
                      className={`w-full text-left border rounded-lg px-3 py-2 text-sm transition ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-800 hover:bg-slate-50 border-slate-200"
                      }`}
                    >
                      {choice.text}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-between">
                <button
                  type="button"
                  onClick={handleBackToDashboard}
                  className="px-4 py-2 text-sm border rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Exit revision
                </button>

                <button
                  type="button"
                  onClick={handleReviewNext}
                  className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  {reviewIndex < reviewItems.length - 1
                    ? "Next question"
                    : "Finish revision"}
                </button>
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-600">
              <p>You answered all questions correctly in this attempt.</p>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleBackToDashboard}
                  className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Back to dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </LayoutShell>
    );
  }

  // ==========================
  // UI: Results screen
  // ==========================
  if (result) {
    return (
      <LayoutShell title={quiz.title}>
        <div className="max-w-lg mx-auto bg-white shadow rounded-lg p-6">
          <h1 className="text-xl font-semibold mb-4">Quiz result</h1>

          <p className="text-sm text-slate-700">
            Score: <span className="font-semibold">{result.score}%</span>
          </p>
          <p className="text-sm text-slate-700">
            Correct answers:{" "}
            <span className="font-semibold">{result.total_correct}</span>
          </p>
          <p className="text-sm text-slate-700">
            Wrong answers:{" "}
            <span className="font-semibold">{result.total_wrong}</span>
          </p>

          {wrongSummary.length > 0 && (
            <div className="mt-6 border-t pt-4">
              <h2 className="text-sm font-semibold text-slate-800 mb-2">
                Review your wrong answers
              </h2>
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {wrongSummary.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-3 rounded-md border border-red-300 bg-red-50"
                  >
                    <p className="text-sm font-semibold text-slate-800 mb-1">
                      Q{idx + 1}. {item.question_text}
                    </p>

                    <p className="text-xs font-semibold text-red-700">
                      Your answer:{" "}
                      <span className="font-normal">
                        {item.selected_choice_text ||
                          item.short_answer_text ||
                          "No answer"}
                      </span>
                    </p>

                    {item.correct_answer_text && (
                      <p className="text-xs font-semibold text-emerald-700 mt-1">
                        Correct answer:{" "}
                        <span className="font-normal">
                          {item.correct_answer_text}
                        </span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3 justify-between">
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="px-4 py-2 text-sm border rounded-lg text-slate-700 hover:bg-slate-50"
            >
              Back to dashboard
            </button>

            {result.total_wrong > 0 && attempt && (
              <button
                type="button"
                onClick={handleStartReview}
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Review wrong questions
              </button>
            )}
          </div>
        </div>
      </LayoutShell>
    );
  }

  // ==========================
  // UI: Before attempt starts
  // ==========================
  if (!attempt) {
    return (
      <LayoutShell title={quiz.title}>
        <div className="max-w-lg mx-auto bg-white shadow rounded-lg p-6">
          <h1 className="text-xl font-semibold mb-2">{quiz.title}</h1>
          <p className="text-sm text-slate-600 mb-4">
            {quiz.description || "No description"}
          </p>

          <p className="text-sm text-slate-600 mb-1">
            Time limit:{" "}
            {quiz.time_limit_seconds
              ? `${Math.round(quiz.time_limit_seconds / 60)} minutes`
              : "No limit"}
          </p>

          <p className="text-xs text-slate-500 mb-6">
            The quiz will start as soon as you press the button below.
          </p>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={handleBackToDashboard}
              className="px-4 py-2 text-sm border rounded-lg text-slate-700 hover:bg-slate-50"
            >
              Back to dashboard
            </button>
            <button
              type="button"
              onClick={handleStart}
              disabled={starting}
              className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60"
            >
              {starting ? "Starting..." : "Start quiz"}
            </button>
          </div>
        </div>
      </LayoutShell>
    );
  }

  // ==========================
  // UI: Active attempt screen
  // ==========================
  return (
    <LayoutShell title={quiz.title}>
      <div className="max-w-2xl mx-auto bg-white shadow rounded-lg p-6">
        {/* Timer */}
        {initialTime && timeLeft !== null && (
          <div className="mb-5">
            <div className="relative w-full bg-slate-200 rounded-full h-6 overflow-hidden">
              <div
                className={`h-6 ${timerBarClass} transition-all`}
                style={{ width: `${percentLeft}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-white">
                {timerLabel}
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-500 mb-2">
          Question {currentIndex + 1} of {questions.length}
        </p>

        <h2 className="font-medium mb-4 text-slate-800">
          {currentQuestion?.text}
        </h2>

        <div className="space-y-2">
          {/* ⭐ SHORT ANSWER INPUT */}
          {currentQuestion?.qtype === "short" && (
            <input
              type="text"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Type your answer..."
              value={shortAnswers[currentQuestion.id] || ""}
              onChange={(e) =>
                setShortAnswers({
                  ...shortAnswers,
                  [currentQuestion.id]: e.target.value,
                })
              }
            />
          )}

          {/* MCQ / TRUE-FALSE */}
          {(currentQuestion?.qtype === "mcq" ||
            currentQuestion?.qtype === "tf") &&
            (currentQuestion?.choices || []).map((choice) => {
              const isSelected = selectedChoiceId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handleAnswerClick(choice.id)}
                  className={`w-full text-left border rounded-lg px-3 py-2 text-sm transition ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-800 hover:bg-slate-50 border-slate-200"
                  }`}
                  disabled={submitting}
                >
                  {choice.text}
                </button>
              );
            })}
        </div>

        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="px-4 py-2 text-sm border rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Previous
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex === questions.length - 1}
              className="px-4 py-2 text-sm border rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>

            <button
              type="button"
              onClick={handleFinish}
              disabled={finishing}
              className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-60"
            >
              {finishing ? "Finishing..." : "Finish quiz"}
            </button>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
