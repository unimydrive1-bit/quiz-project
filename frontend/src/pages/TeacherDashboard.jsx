import React, { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth";
import {
  fetchAllQuizzesForTeacher,
  createQuiz,
  deleteQuiz,
  fetchAllStudentsForTeacher,
  assignQuizToStudents,
} from "../api/quizzes";
import { Link } from "react-router-dom";
import LayoutShell from "../components/LayoutShell";

export default function TeacherDashboard() {
  const { authTokens } = useAuth();
  const token = authTokens?.access || null;

  const [quizzes, setQuizzes] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Create Quiz Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(1);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [unlimitedAttempts, setUnlimitedAttempts] = useState(false);

  // Assign Modal States
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignQuiz, setAssignQuiz] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(false);

  // Load quizzes
  const loadQuizzes = async () => {
    try {
      const response = await fetchAllQuizzesForTeacher();
      setQuizzes(response.data);
    } catch (err) {
      console.error("Failed to load quizzes", err);
    }
  };

  useEffect(() => {
    if (token) loadQuizzes();
  }, [token]);

  // Create Quiz
  const handleCreateQuiz = async () => {
    if (!title.trim()) return alert("Please enter a title.");
    if (timeLimitMinutes < 1) return alert("Time limit must be at least 1 minute.");
    if (!unlimitedAttempts && maxAttempts < 1)
      return alert("Max attempts must be at least 1.");

    try {
      const payload = {
        title,
        description,
        time_limit_seconds: timeLimitMinutes * 60,
        max_attempts: unlimitedAttempts ? null : maxAttempts,
        shuffle_questions: false,
      };

      const res = await createQuiz(payload);
      await loadQuizzes();

      alert(`Quiz created at: ${new Date(res.data.created_at).toLocaleString()}`);

      setShowModal(false);
      setTitle("");
      setDescription("");
      setTimeLimitMinutes(1);
      setMaxAttempts(1);
      setUnlimitedAttempts(false);
    } catch (err) {
      console.error("Failed to create quiz", err);
      alert("Failed to create quiz");
    }
  };

  // Delete Quiz
  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) return;

    try {
      await deleteQuiz(quizId);
      await loadQuizzes();
    } catch (err) {
      console.error("Failed to delete quiz", err);
      alert("Failed to delete quiz");
    }
  };

  // Open Assign Modal
  const openAssignModal = async (quiz) => {
    setAssignQuiz(quiz);
    setShowAssignModal(true);
    setStudents([]);
    setSelectedStudents([]);
    setStudentsLoading(true);

    try {
      const res = await fetchAllStudentsForTeacher();
      setStudents(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to load students");
    } finally {
      setStudentsLoading(false);
    }
  };

  // Toggle student checkbox
  const toggleStudent = (id) => {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  // Assign quiz to selected students
  const handleAssignSave = async () => {
    if (!assignQuiz) return;
    if (selectedStudents.length === 0) return alert("Select at least one student.");

    setAssignLoading(true);

    try {
      await assignQuizToStudents(assignQuiz.id, { students: selectedStudents });
      alert("Quiz assigned successfully");
      setShowAssignModal(false);
    } catch (err) {
      console.error(err);
      alert("Failed to assign quiz");
    } finally {
      setAssignLoading(false);
    }
  };

  return (
    <LayoutShell title="Teacher Dashboard">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Your Quizzes</h1>

        <button
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          onClick={() => setShowModal(true)}
        >
          + Create Quiz
        </button>
      </div>

      {/* QUIZ LIST */}
      <div className="grid md:grid-cols-2 gap-4">
        {quizzes.map((quiz) => {
          const hasQuestions =
            Array.isArray(quiz.questions) && quiz.questions.length > 0;

          return (
            <div
              key={quiz.id}
              className="bg-white shadow rounded-lg p-4 hover:shadow-md transition relative"
            >
              <button
                onClick={() => handleDeleteQuiz(quiz.id)}
                className="absolute top-2 right-2 text-red-600 hover:text-red-800 text-sm"
              >
                ✖
              </button>

              <h3 className="text-xl font-semibold">{quiz.title}</h3>
              <p className="text-sm text-slate-500 mt-1">{quiz.description}</p>

              <p className="text-xs text-slate-500 mt-2">
                Time limit: {quiz.time_limit_seconds / 60} minutes
              </p>

              <p className="text-xs text-slate-500">
                Attempts allowed:{" "}
                {quiz.max_attempts === null ? "unlimited" : quiz.max_attempts}
              </p>

              <p className="text-xs text-slate-500">
                Created: {new Date(quiz.created_at).toLocaleString()}
              </p>

              {!hasQuestions && (
                <p className="text-xs text-red-500 mt-3">
                  No questions added to this quiz yet.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/teacher/quizzes/${quiz.id}/questions`}
                  className="px-3 py-1.5 text-xs bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Manage questions
                </Link>

                <button
                  type="button"
                  onClick={() => openAssignModal(quiz)}
                  disabled={!hasQuestions}
                  className={`px-3 py-1.5 text-xs rounded-lg ${
                    hasQuestions
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "bg-slate-200 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  Assign
                </button>

                <Link
                  to={`/teacher/quizzes/${quiz.id}/attempts`}
                  className={`px-3 py-1.5 text-xs rounded-lg ${
                    hasQuestions
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "pointer-events-none bg-slate-200 text-slate-500"
                  }`}
                >
                  Results
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE QUIZ MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
            <h2 className="text-xl font-bold mb-4">Create New Quiz</h2>

            <label className="label">Title</label>
            <input
              className="input mb-3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <label className="label">Description</label>
            <textarea
              className="input mb-4"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            ></textarea>

            <label className="label">Time Limit (Minutes)</label>
            <input
              type="number"
              min="1"
              className="input mb-4"
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
            />

            <label className="label">Max Attempts</label>
            <input
              type="number"
              min="1"
              disabled={unlimitedAttempts}
              className={`input mb-1 ${
                unlimitedAttempts ? "bg-gray-200" : ""
              }`}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
            />

            <label className="flex items-center gap-2 mt-1 mb-4">
              <input
                type="checkbox"
                checked={unlimitedAttempts}
                onChange={(e) => setUnlimitedAttempts(e.target.checked)}
              />
              Unlimited Attempts
            </label>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-200 rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={handleCreateQuiz}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN QUIZ MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg max-h-[80vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-3">
              Assign Quiz: {assignQuiz?.title}
            </h2>

            {studentsLoading ? (
              <p className="text-sm text-slate-500">Loading students...</p>
            ) : (
              <div className="border rounded-lg divide-y mb-4 max-h-64 overflow-y-auto">
                {students.length === 0 ? (
                  <p className="text-sm text-slate-500 p-3">
                    No students available.
                  </p>
                ) : (
                  students.map((s) => (
                    <label
                      key={s.id}
                      className="flex justify-between items-center p-3 text-sm cursor-pointer"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">
                          {s.username}
                        </p>
                        <p className="text-xs text-slate-500">
                          ID: {s.university_id || "—"}
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={selectedStudents.includes(s.id)}
                        onChange={() => toggleStudent(s.id)}
                      />
                    </label>
                  ))
                )}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 bg-slate-200 rounded-lg hover:bg-slate-300"
              >
                Cancel
              </button>

              <button
                disabled={assignLoading}
                onClick={handleAssignSave}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                {assignLoading ? "Assigning..." : "Assign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </LayoutShell>
  );
}
