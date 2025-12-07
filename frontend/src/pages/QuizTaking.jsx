import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { fetchQuiz, startQuizAttempt } from "../api/quizzes";
import {
  fetchAttempt,
  submitAnswer,
  finishAttempt,
  reviewWrongAnswers,
} from "../api/attempts";

import LayoutShell from "../components/LayoutShell";

export default function QuizTaking() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [review, setReview] = useState(null);

  // Selected answer highlight
  const [selectedChoice, setSelectedChoice] = useState({});

  // Timer
  const [timeLeft, setTimeLeft] = useState(null);
  const [duration, setDuration] = useState(null);

  // Revision Mode
  const [isRevising, setIsRevising] = useState(false);
  const [reviseQuestions, setReviseQuestions] = useState([]);
  const [reviseIndex, setReviseIndex] = useState(0);
  const [reviseSelections, setReviseSelections] = useState({});

  // Load quiz
  useEffect(() => {
    const load = async () => {
      const res = await fetchQuiz(quizId);
      setQuiz(res.data);
    };
    load();
  }, [quizId]);

  // Start attempt
  const handleStart = async () => {
    try {
      const res = await startQuizAttempt(quizId);
      setAttempt(res.data);

      const totalSeconds = res.data.time_limit_seconds;
      setDuration(totalSeconds);
      setTimeLeft(totalSeconds);
    } catch (err) {
      alert(err.response?.data?.detail || "Unable to start attempt.");
    }
  };

  // Load attempt state
  useEffect(() => {
    if (!attempt?.id) return;
    const load = async () => {
      try {
        const res = await fetchAttempt(attempt.id);
        setAttempt(res.data);
      } catch {}
    };
    load();
  }, [attempt?.id]);

  const questions = useMemo(
    () => attempt?.quiz?.questions || [],
    [attempt]
  );

  const currentQuestion = questions[currentIndex];

  // TIMER COUNTDOWN
  useEffect(() => {
    if (!timeLeft || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinish(); 
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Progress Bar
  const TimeBar = () => {
    if (!duration) return null;

    const percent = (timeLeft / duration) * 100;

    let barColor = "bg-green-500";
    if (percent <= 60 && percent > 30) barColor = "bg-orange-400";
    if (percent <= 30) barColor = "bg-red-600";

    return (
      <div className="w-full bg-slate-200 rounded-lg h-6 overflow-hidden mb-4 relative">
        <div
          className={`${barColor} h-full transition-all duration-500`}
          style={{ width: `${percent}%` }}
        ></div>

        <span className="absolute inset-0 flex items-center justify-center text-white font-semibold text-xs">
          {formatTime(timeLeft)}
        </span>
      </div>
    );
  };

  // Submit Answer
  const handleAnswer = async (choiceId) => {
    if (!currentQuestion || !attempt) return;

    setSelectedChoice((prev) => ({
      ...prev,
      [currentQuestion.id]: choiceId,
    }));

    setSubmitting(true);
    try {
      await submitAnswer(attempt.id, {
        question: currentQuestion.id,
        selected_choice: choiceId,
      });

      const res = await fetchAttempt(attempt.id);
      setAttempt(res.data);
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (currentIndex < questions.length - 1)
      setCurrentIndex((i) => i + 1);
  };

  const goPrev = () => {
    if (currentIndex > 0)
      setCurrentIndex((i) => i - 1);
  };

  // Finish quiz
  const handleFinish = async () => {
    if (!attempt) return;
    setFinishing(true);

    try {
      const res = await finishAttempt(attempt.id);
      const rev = await reviewWrongAnswers(attempt.id);

      setReview({
        score: res.data.score,
        total_correct: res.data.total_correct,
        total_wrong: res.data.total_wrong,
        wrong_answers: rev.data,
      });
    } finally {
      setFinishing(false);
    }
  };

  const backToDashboard = () => navigate("/student");

  // Revision Mode
  const startRevision = () => {
    if (!review || !quiz) return;

    const wrongIds = review.wrong_answers.map((w) => w.question);
    const uniqueIds = [...new Set(wrongIds)];

    const qs = quiz.questions.filter((q) => uniqueIds.includes(q.id));

    setReviseQuestions(qs);
    setReviseIndex(0);
    setReviseSelections({});
    setIsRevising(true);
  };

  const handleReviseSelect = (qId, choiceId) => {
    setReviseSelections((prev) => ({
      ...prev,
      [qId]: choiceId,
    }));
  };

  const handleReviseNext = () => {
    if (reviseIndex < reviseQuestions.length - 1) {
      setReviseIndex((i) => i + 1);
    } else {
      setIsRevising(false);
      alert("Revision complete!");
    }
  };

  const exitRevision = () => navigate("/student");

  // --------------------------
  // UI RENDERING
  // --------------------------

  if (!quiz) {
    return (
      <LayoutShell title="Quiz">
        <p>Loading...</p>
      </LayoutShell>
    );
  }

  // REVIEW SCREEN
  if (review) {
    if (isRevising && reviseQuestions.length > 0) {
      const q = reviseQuestions[reviseIndex];
      const selected = reviseSelections[q.id];

      return (
        <LayoutShell title={`Revise: ${quiz.title}`}>
          <div className="card max-w-xl mx-auto">
            <p className="text-xs text-slate-500 mb-2">
              Revision mode — Only your wrong questions.
            </p>

            <h2 className="text-lg font-semibold mb-3">{q.text}</h2>

            {q.choices?.map((c) => (
              <button
                key={c.id}
                onClick={() => handleReviseSelect(q.id, c.id)}
                className={`w-full text-left px-3 py-2 rounded-lg border mb-2 ${
                  selected === c.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {c.text}
              </button>
            ))}

            <div className="flex justify-between mt-4">
              <button
                onClick={exitRevision}
                className="px-4 py-2 bg-slate-200 rounded-lg"
              >
                Exit
              </button>

              <button
                onClick={handleReviseNext}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
              >
                {reviseIndex === reviseQuestions.length - 1
                  ? "Finish"
                  : "Next"}
              </button>
            </div>
          </div>
        </LayoutShell>
      );
    }

    return (
      <LayoutShell title={quiz.title}>
        <div className="card max-w-xl mx-auto">
          <h2 className="text-xl font-bold mb-2">Quiz Completed</h2>
          <p className="mb-1">Score: {review.score}%</p>
          <p className="mb-4">
            Correct: {review.total_correct} — Wrong: {review.total_wrong}
          </p>

          {review.wrong_answers.length > 0 && (
            <button
              onClick={startRevision}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg mr-2"
            >
              Revise Wrong Answers
            </button>
          )}

          <button
            onClick={backToDashboard}
            className="px-4 py-2 bg-slate-200 rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </LayoutShell>
    );
  }

  // QUIZ NORMAL MODE
  return (
    <LayoutShell title={quiz.title}>
      {!attempt ? (
        <div className="card max-w-xl mx-auto">
          <p className="text-sm text-slate-500 mb-2">
            Time Limit:{" "}
            {quiz.time_limit_seconds
              ? `${Math.round(quiz.time_limit_seconds / 60)} minutes`
              : "No limit"}
          </p>

          <button
            onClick={handleStart}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg"
          >
            Start Quiz
          </button>
        </div>
      ) : (
        <div className="card max-w-xl mx-auto">

          {/* TIMER PROGRESS BAR */}
          <TimeBar />

          <div className="flex justify-between mb-2 text-xs text-slate-500">
            <span>
              Question {currentIndex + 1} of {questions.length}
            </span>
          </div>

          <h2 className="text-lg font-semibold mb-3">
            {currentQuestion.text}
          </h2>

          {currentQuestion.choices?.map((choice) => (
            <button
              key={choice.id}
              onClick={() => handleAnswer(choice.id)}
              disabled={submitting}
              className={`w-full text-left px-3 py-2 rounded-lg border mb-2 ${
                selectedChoice[currentQuestion.id] === choice.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {choice.text}
            </button>
          ))}

          <div className="flex justify-between mt-4">
            <button
              onClick={goPrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 bg-slate-200 rounded-lg disabled:opacity-40"
            >
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                onClick={goNext}
                className="px-4 py-2 bg-slate-200 rounded-lg"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg"
              >
                Finish Quiz
              </button>
            )}
          </div>
        </div>
      )}
    </LayoutShell>
  );
}
