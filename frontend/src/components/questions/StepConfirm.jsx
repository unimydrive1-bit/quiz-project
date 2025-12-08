import React from "react";

const StepConfirm = ({
  text,
  qtype,
  choices,
  tfValue,
  referenceAnswer,
  onBack,
  onSave,
  editing,
}) => {
  return (
    <div className="p-6 bg-white shadow rounded-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editing ? "Confirm Changes" : "Step 4: Confirm & Save Question"}
      </h2>

      <p className="font-medium">Question:</p>
      <p>{text}</p>

      <p className="font-medium mt-4">Type:</p>
      <p className="uppercase">{qtype}</p>

      {qtype === "mcq" && (
        <>
          <p className="font-medium mt-4 mb-1">Choices:</p>
          <ul className="list-disc ml-6">
            {choices.map((c, i) => (
              <li
                key={i}
                className={c.is_correct ? "font-bold text-green-700" : ""}
              >
                {c.text}
              </li>
            ))}
          </ul>
        </>
      )}

      {qtype === "tf" && (
        <>
          <p className="font-medium mt-4 mb-1">Correct Answer:</p>
          <p className="text-green-700 font-semibold">
            {tfValue === "true" ? "True" : "False"}
          </p>
        </>
      )}

      {qtype === "short" && (
        <>
          <p className="font-medium mt-4 mb-1">Correct Answer:</p>
          <p className="text-green-700 font-semibold">
            {referenceAnswer || "—"}
          </p>
        </>
      )}

      <div className="flex justify-between mt-6">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
        >
          Back
        </button>

        <button
          onClick={onSave}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          {editing ? "Update Question" : "Save Question"}
        </button>
      </div>
    </div>
  );
};

export default StepConfirm;
