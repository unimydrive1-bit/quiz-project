import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchSuperAdminUsers, deleteSuperAdminUser } from "../api/superAdmin";

export default function SuperAdminPanel() {
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    // Redirect if not logged in through secret form
    const ok = localStorage.getItem("adminSecret");
    if (!ok) return navigate("/admins-form");

    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await fetchSuperAdminUsers();
      setTeachers(res.data.teachers);
      setStudents(res.data.students);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;

    try {
      await deleteSuperAdminUser(id);
      loadUsers(); // refresh list
    } catch (err) {
      console.error(err);
    }
  };

  const logout = () => {
    localStorage.removeItem("adminSecret");
    navigate("/");
  };

  return (
    <div className="min-h-screen p-10 bg-slate-100">
      <h1 className="text-3xl font-bold mb-6 text-indigo-700">Super Admin Panel</h1>

      <button
        onClick={logout}
        className="px-4 py-2 bg-red-600 text-white rounded mb-8"
      >
        Logout
      </button>

      {/* TEACHERS */}
      <h2 className="text-2xl font-semibold mt-4 mb-2">Teachers</h2>
      <div className="bg-white p-4 rounded shadow">
        {teachers.length === 0 ? (
          <p>No teachers found.</p>
        ) : (
          <ul className="space-y-2">
            {teachers.map((t) => (
              <li key={t.id} className="flex justify-between items-center">
                <span>{t.username} — {t.email}</span>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="px-3 py-1 bg-red-600 text-white rounded"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* STUDENTS */}
      <h2 className="text-2xl font-semibold mt-8 mb-2">Students</h2>
      <div className="bg-white p-4 rounded shadow">
        {students.length === 0 ? (
          <p>No students found.</p>
        ) : (
          <ul className="space-y-2">
            {students.map((s) => (
              <li key={s.id} className="flex justify-between items-center">
                <span>
                  {s.username} — {s.email} — ID: {s.university_id}
                </span>
                <button
                  onClick={() => handleDelete(s.id)}
                  className="px-3 py-1 bg-red-600 text-white rounded"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
