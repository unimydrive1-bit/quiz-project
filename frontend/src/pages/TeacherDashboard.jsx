import React, { useEffect, useState, useMemo } from "react";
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

  // Create Quiz Modal
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(1);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [unlimitedAttempts, setUnlimitedAttempts] = useState(false);

  // Assign Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignQuiz, setAssignQuiz] = useState(null);

  // Students
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);

  // Section filter for assign modal
  const [sectionFilter, setSectionFilter] = useState("all");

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

  // Create quiz
  const handleCreateQuiz = async () => {
    if (!title.trim()) return alert("Please enter a title.");
    if (timeLimitMinutes < 1)
      return alert("Time limit must be at least 1 minute.");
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

      alert(
        `Quiz created at: ${
          res.data.created_at
            ? new Date(res.data.created_at).toLocaleString()
            : "just now"
        }`
      );

      // reset form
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

  // Delete quiz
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
    setSectionFilter("all");
    setStudentsLoading(true);

    try {
      const res = await fetchAllStudentsForTeacher(); // already filtered by backend
      setStudents(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to load students");
    } finally {
      setStudentsLoading(false);
    }
  };

  // Get all sections from loaded students
  const teacherSections = useMemo(() => {
    const map = new Map();
    students.forEach((stu) => {
      if (Array.isArray(stu.sections)) {
        stu.sections.forEach((sec) => {
          if (sec && sec.id != null) {
            map.set(sec.id, sec.code);
          }
        });
      }
    });
    return Array.from(map.entries()).map(([id, code]) => ({ id, code }));
  }, [students]);

  // Toggle individual student select
  const toggleStudent = (id) => {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  // Filter students by selected section
  const filteredStudents = useMemo(() => {
    if (sectionFilter === "all") return students;

    return students.filter((stu) =>
      Array.isArray(stu.sections)
        ? stu.sections.some((sec) => sec.id === Number(sectionFilter))
        : false
    );
  }, [students, sectionFilter]);

  // Select all students visible
  const selectAllFiltered = () => {
    const ids = filteredStudents.map((stu) => stu.id);
    setSelectedStudents(ids);
  };

  // Unselect all visible
  const unselectAllFiltered = () => {
    const ids = filteredStudents.map((stu) => stu.id);
    setSelectedStudents((prev) => prev.filter((id) => !ids.includes(id)));
  };

  // Assign quiz
  const [assignLoading, setAssignLoading] = useState(false);

  const handleAssignSave = async () => {
    if (!assignQuiz) return;
    if (selectedStudents.length === 0)
      return alert("Select at least one student.");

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
      {/* HEADER */}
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
                Time limit:{" "}
                {(quiz.time_limit_seconds ?? 0) / 60} minutes
              </p>

              <p className="text-xs text-slate-500">
                Attempts:{" "}
                {quiz.max_attempts === null ? "unlimited" : quiz.max_attempts}
              </p>

              <p className="text-xs text-slate-500">
                Created:{" "}
                {quiz.created_at
                  ? new Date(quiz.created_at).toLocaleString()
                  : "—"}
              </p>

              {!hasQuestions && (
                <p className="text-xs text-red-500 mt-3">
                  No questions added yet.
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
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg">
            <h2 className="text-xl font-bold mb-4">Create New Quiz</h2>

            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              className="w-full border rounded px-3 py-2 mb-3 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              className="w-full border rounded px-3 py-2 mb-3 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <label className="block text-sm font-medium mb-1">
              Time Limit (Minutes)
            </label>
            <input
              type="number"
              min="1"
              className="w-full border rounded px-3 py-2 mb-3 text-sm"
              value={timeLimitMinutes}
              onChange={(e) =>
                setTimeLimitMinutes(Number(e.target.value) || 1)
              }
            />

            <label className="block text-sm font-medium mb-1">
              Max Attempts
            </label>
            <input
              type="number"
              min="1"
              disabled={unlimitedAttempts}
              className={`w-full border rounded px-3 py-2 mb-1 text-sm ${
                unlimitedAttempts ? "bg-gray-200" : ""
              }`}
              value={maxAttempts}
              onChange={(e) =>
                setMaxAttempts(Number(e.target.value) || 1)
              }
            />

            <label className="flex items-center gap-2 mt-1 mb-4 text-sm">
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
                className="px-4 py-2 bg-slate-200 rounded-lg text-sm"
              >
                Cancel
              </button>

              <button
                onClick={handleCreateQuiz}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN MODAL */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-lg max-h-[80vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-3">
              Assign Quiz: {assignQuiz?.title}
            </h2>

            {/* SECTION FILTER */}
            {teacherSections.length > 0 && (
              <div className="mb-3">
                <label className="text-sm font-medium">Filter by Section:</label>
                <select
                  className="border px-3 py-2 rounded w-full mt-1"
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                >
                  <option value="all">All Students</option>
                  {teacherSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.code}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* SELECT ALL BUTTONS */}
            <div className="flex gap-3 mb-3">
              <button
                onClick={selectAllFiltered}
                className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-xs"
              >
                Select All
              </button>

              <button
                onClick={unselectAllFiltered}
                className="px-3 py-1 bg-slate-300 text-slate-700 rounded hover:bg-slate-400 text-xs"
              >
                Unselect All
              </button>
            </div>

            {/* STUDENTS LIST */}
            {studentsLoading ? (
              <p className="text-sm text-slate-500">Loading students...</p>
            ) : (
              <div className="border rounded-lg divide-y mb-4 max-h-64 overflow-y-auto">
                {filteredStudents.length === 0 ? (
                  <p className="text-sm text-slate-500 p-3">
                    No students for this section.
                  </p>
                ) : (
                  filteredStudents.map((s) => (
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

            {/* BUTTONS */}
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
