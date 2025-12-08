import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import {
  getQuestionsForQuiz,
  createQuestion,
  deleteQuestion,
  createChoice,
  updateQuestion,
} from "../api/questions";

import StepType from "../components/questions/StepType";
import StepText from "../components/questions/StepText";
import StepTrueFalse from "../components/questions/StepTrueFalse";
import StepChoices from "../components/questions/StepChoices";
import StepConfirm from "../components/questions/StepConfirm";

export default function ManageQuestions() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { authTokens } = useAuth();
  const token = authTokens?.access || null;

  const [questions, setQuestions] = useState([]);

  // Wizard state
  const [step, setStep] = useState(1);
  const [qtype, setQtype] = useState("mcq");
  const [text, setText] = useState("");
  const [referenceAnswer, setReferenceAnswer] = useState("");
  const [choices, setChoices] = useState([
    { text: "", is_correct: false },
    { text: "", is_correct: false },
  ]);
  const [tfValue, setTfValue] = useState("true");

  // EDIT MODE
  const [editing, setEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const loadQuestions = async () => {
    try {
      const data = await getQuestionsForQuiz(quizId, token);
      setQuestions(data);
    } catch (err) {
      console.error("Failed to load questions", err);
    }
  };

  useEffect(() => {
    if (token) loadQuestions();
  }, [quizId, token]);

  const resetWizard = () => {
    setStep(1);
    setQtype("mcq");
    setText("");
    setReferenceAnswer("");
    setChoices([
      { text: "", is_correct: false },
      { text: "", is_correct: false },
    ]);
    setTfValue("true");
    setEditing(false);
    setEditingId(null);
  };

  // ⭐ ENTER EDIT MODE
  const handleEditQuestion = (q) => {
    setEditing(true);
    setEditingId(q.id);
    setQtype(q.qtype);
    setText(q.text);
    setReferenceAnswer(q.reference_answer || "");

    if (q.qtype === "mcq") {
      setChoices(q.choices);
    }

    if (q.qtype === "tf") {
      const trueChoice = q.choices.find((c) => c.text === "True");
      setTfValue(trueChoice?.is_correct ? "true" : "false");
    }

    setStep(2);
  };

  // ⭐ SAVE NEW OR UPDATED QUESTION
  const handleSaveQuestion = async () => {
    if (!token) return;

    try {
      if (editing) {
        // ---------------------------
        // UPDATE EXISTING QUESTION
        // ---------------------------
        await updateQuestion(
          editingId,
          {
            text,
            reference_answer: qtype === "short" ? referenceAnswer : null,
          },
          token
        );

        await loadQuestions();
        resetWizard();
        return;
      }

      // ---------------------------
      // CREATE NEW QUESTION
      // ---------------------------
      const payload = {
        quiz: quizId,
        text,
        qtype,
        points: 1,
        order: questions.length + 1,
        reference_answer: qtype === "short" ? referenceAnswer : null,
      };

      const question = await createQuestion(payload, token);

      if (qtype === "mcq") {
        for (let i = 0; i < choices.length; i++) {
          const c = choices[i];
          if (!c.text.trim()) continue;

          await createChoice(
            {
              question: question.id,
              text: c.text,
              is_correct: !!c.is_correct,
              order: i,
            },
            token
          );
        }
      }

      if (qtype === "tf") {
        await createChoice(
          {
            question: question.id,
            text: "True",
            is_correct: tfValue === "true",
            order: 0,
          },
          token
        );
        await createChoice(
          {
            question: question.id,
            text: "False",
            is_correct: tfValue === "false",
            order: 1,
          },
          token
        );
      }

      await loadQuestions();
      resetWizard();
    } catch (err) {
      console.error("Failed to save question", err);
      alert("Failed to save question");
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!token) return;
    if (!window.confirm("Delete this question?")) return;

    try {
      await deleteQuestion(id, token);
      loadQuestions();
    } catch (err) {
      console.error("Failed to delete question", err);
      alert("Failed to delete question");
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Manage Questions</h1>

        <button
          onClick={() => navigate("/teacher")}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
        >
          Save Quiz & Return to Dashboard
        </button>
      </div>

      {/* Existing questions */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-3">Existing Questions</h2>

        {questions.length === 0 && (
          <p className="text-sm text-gray-500">No questions yet.</p>
        )}

        <ul className="space-y-3">
          {questions.map((q) => (
            <li
              key={q.id}
              className="p-3 bg-slate-50 rounded border flex justify-between items-center"
            >
              <span>{q.text}</span>

              <div className="flex gap-3">
                <button
                  onClick={() => handleEditQuestion(q)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Wizard steps */}
      {step === 1 && (
        <StepType qtype={qtype} setQtype={setQtype} onNext={() => setStep(2)} />
      )}

      {step === 2 && (
        <StepText
          text={text}
          setText={setText}
          referenceAnswer={referenceAnswer}
          setReferenceAnswer={setReferenceAnswer}
          qtype={qtype}
          onNext={() => setStep(3)}
        />
      )}

      {step === 3 && qtype === "mcq" && (
        <StepChoices choices={choices} setChoices={setChoices} onBack={() => setStep(2)} onNext={() => setStep(4)} />
      )}

      {step === 3 && qtype === "tf" && (
        <StepTrueFalse tfValue={tfValue} setTfValue={setTfValue} onBack={() => setStep(2)} onNext={() => setStep(4)} />
      )}

      {step === 3 && qtype === "short" && setStep(4)}

      {step === 4 && (
        <StepConfirm
          text={text}
          qtype={qtype}
          choices={choices}
          tfValue={tfValue}
          referenceAnswer={referenceAnswer}
          onBack={() => setStep(3)}
          onSave={handleSaveQuestion}
          editing={editing}
        />
      )}
    </div>
  );
}
