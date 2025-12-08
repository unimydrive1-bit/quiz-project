// frontend/src/pages/SuperAdminPanel.jsx

import { useEffect, useState } from "react";
import {
  fetchSuperAdminUsers,
  deleteSuperAdminUser,
  fetchSections,
  createSection,
  deleteSection,
  assignSections,
} from "../api/superAdmin";

export default function SuperAdminPanel() {
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [sections, setSections] = useState([]);

  const [sectionCodeInput, setSectionCodeInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Assign modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedSections, setSelectedSections] = useState([]);

  // Load users + sections
  const loadUsers = async () => {
    const res = await fetchSuperAdminUsers();
    setTeachers(res.data.teachers);
    setStudents(res.data.students);
  };

  const loadSections = async () => {
    const res = await fetchSections();
    setSections(res.data);
  };

  useEffect(() => {
    loadUsers();
    loadSections();
  }, []);

  // ---------------------------
  // CREATE NEW SECTION
  // ---------------------------
  const handleCreateSection = async () => {
    if (!sectionCodeInput.trim()) {
      setErrorMsg("Section code is required");
      return;
    }

    try {
      await createSection(sectionCodeInput.trim());
      setSectionCodeInput("");
      setErrorMsg("");
      loadSections();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || "Invalid format");
    }
  };

  // ---------------------------
  // OPEN ASSIGN MODAL
  // ---------------------------
  const openAssignModal = (user) => {
    setSelectedUser(user);
    setSelectedSections(user.sections.map((s) => s.id)); // preload assigned ones
    setIsAssignModalOpen(true);
  };

  // ---------------------------
  // SAVE ASSIGNMENT
  // ---------------------------
  const handleAssignSave = async () => {
    await assignSections({
      user_id: selectedUser.id,
      section_ids: selectedSections,
    });

    setIsAssignModalOpen(false);
    loadUsers(); // refresh table with updated section codes
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6 text-indigo-700">
        Super Admin Control Panel
      </h1>

      {/* =====================
          SECTION MANAGEMENT
      ===================== */}
      <div className="bg-white shadow p-5 rounded mb-10">
        <h2 className="text-xl font-semibold mb-3">Manage Sections</h2>

        <div className="flex gap-3 items-center">
          <input
            className="border rounded px-3 py-2"
            placeholder="1-AE12345"
            value={sectionCodeInput}
            onChange={(e) => setSectionCodeInput(e.target.value)}
          />
          <button
            className="bg-indigo-600 text-white px-4 py-2 rounded"
            onClick={handleCreateSection}
          >
            Add Section
          </button>
        </div>

        {errorMsg && <p className="text-red-500 text-sm mt-2">{errorMsg}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          {sections.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-2 bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full"
            >
              {s.code}
              <button
                onClick={() => {
                  deleteSection(s.id).then(loadSections);
                }}
                className="text-red-600 font-bold ml-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* =====================
          USERS TABLE
      ===================== */}
      <div className="bg-white shadow p-5 rounded mb-10">
        <h2 className="text-xl font-semibold mb-3">Teachers</h2>

        <table className="w-full border">
          <thead className="bg-slate-100">
            <tr className="text-left">
              <th className="p-2 border">Username</th>
              <th className="p-2 border">Email</th>
              <th className="p-2 border">Sections</th>
              <th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-2 border">{t.username}</td>
                <td className="p-2 border">{t.email}</td>

                <td className="p-2 border">
                  {t.sections.length === 0 ? (
                    <span className="text-gray-400">—</span>
                  ) : (
                    t.sections.map((s) => (
                      <span
                        key={s.id}
                        className="inline-block bg-indigo-100 text-indigo-700 px-2 py-1 rounded mr-1 text-sm"
                      >
                        {s.code}
                      </span>
                    ))
                  )}
                </td>

                <td className="p-2 border space-x-2">
                  <button
                    onClick={() => openAssignModal(t)}
                    className="bg-blue-600 text-white px-3 py-1 rounded"
                  >
                    Assign
                  </button>

                  <button
                    onClick={() => {
                      deleteSuperAdminUser(t.id).then(loadUsers);
                    }}
                    className="bg-red-600 text-white px-3 py-1 rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* STUDENTS TABLE */}
        <h2 className="text-xl font-semibold mt-8 mb-3">Students</h2>

        <table className="w-full border">
          <thead className="bg-slate-100">
            <tr className="text-left">
              <th className="p-2 border">Username</th>
              <th className="p-2 border">Email</th>
              <th className="p-2 border">University ID</th>
              <th className="p-2 border">Sections</th>
              <th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-t">
                <td className="p-2 border">{s.username}</td>
                <td className="p-2 border">{s.email}</td>
                <td className="p-2 border">{s.university_id}</td>

                <td className="p-2 border">
                  {s.sections.length === 0 ? (
                    <span className="text-gray-400">—</span>
                  ) : (
                    s.sections.map((sec) => (
                      <span
                        key={sec.id}
                        className="inline-block bg-indigo-100 text-indigo-700 px-2 py-1 rounded mr-1 text-sm"
                      >
                        {sec.code}
                      </span>
                    ))
                  )}
                </td>

                <td className="p-2 border space-x-2">
                  <button
                    onClick={() => openAssignModal(s)}
                    className="bg-blue-600 text-white px-3 py-1 rounded"
                  >
                    Assign
                  </button>

                  <button
                    onClick={() => {
                      deleteSuperAdminUser(s.id).then(loadUsers);
                    }}
                    className="bg-red-600 text-white px-3 py-1 rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* =====================
          ASSIGN MODAL
      ===================== */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg w-[400px] relative">

            <h3 className="text-lg font-semibold mb-4">
              Assign Sections to {selectedUser?.username}
            </h3>

            {sections.map((sec) => (
              <label key={sec.id} className="flex items-center gap-2 mb-2">
                <input
                  type="checkbox"
                  checked={selectedSections.includes(sec.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedSections([...selectedSections, sec.id]);
                    } else {
                      setSelectedSections(
                        selectedSections.filter((id) => id !== sec.id)
                      );
                    }
                  }}
                />
                {sec.code}
              </label>
            ))}

            <div className="mt-4 flex justify-between">
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="bg-gray-300 px-4 py-2 rounded"
              >
                Cancel
              </button>

              <button
                onClick={handleAssignSave}
                className="bg-green-600 text-white px-4 py-2 rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
