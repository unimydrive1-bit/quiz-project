import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import LayoutShell from "../components/LayoutShell";
import { fetchTeacherQuizAttempts } from "../api/quizzes";

export default function TeacherQuizAttempts() {
  const { quizId } = useParams();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quizTitle, setQuizTitle] = useState("");

  // Section filter
  const [sectionFilter, setSectionFilter] = useState("all");

  // Extract sections from attempts
  const teacherSections = useMemo(() => {
    const set = new Map();
    attempts.forEach((a) => {
      if (a.student?.sections) {
        a.student.sections.forEach((sec) => {
          set.set(sec.id, sec.code);
        });
      }
    });
    return Array.from(set.entries()).map(([id, code]) => ({ id, code }));
  }, [attempts]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchTeacherQuizAttempts(quizId);
        setAttempts(res.data || []);

        if (res.data && res.data.length > 0) {
          setQuizTitle(res.data[0].quiz?.title || "");
        }
      } catch (err) {
        console.error("Failed to load quiz attempts", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [quizId]);

  // Apply section filter
  const filteredAttempts = useMemo(() => {
    if (sectionFilter === "all") return attempts;

    return attempts.filter((a) =>
      a.student?.sections?.some((sec) => sec.id === Number(sectionFilter))
    );
  }, [attempts, sectionFilter]);

  // ================================
  // STATS USING *LATEST* ATTEMPT ONLY
  // ================================
  const stats = useMemo(() => {
    const finished = filteredAttempts.filter(
      (a) => a.status === "finished" && a.score !== null && a.score !== undefined
    );

    if (finished.length === 0) {
      return {
        rows: [],
        average: null,
        highest: null,
        lowest: null,
      };
    }

    // Map studentId → latest attempt by finish_time
    const latestAttempts = new Map();

    for (const a of finished) {
      const studentId = a.student.id;
      const prev = latestAttempts.get(studentId);

      if (!prev || new Date(a.finish_time) > new Date(prev.finish_time)) {
        latestAttempts.set(studentId, a);
      }
    }

    // Convert latest attempts to rows
    const rows = Array.from(latestAttempts.values()).map((a) => ({
      studentId: a.student.id,
      studentName: a.student_name,
      universityId: a.student_university_id,
      latestScore: a.score,
    }));

    const scores = rows.map((r) => r.latestScore);

    return {
      rows,
      average: Number(
        (scores.reduce((acc, v) => acc + v, 0) / scores.length).toFixed(2)
      ),
      highest: Math.max(...scores),
      lowest: Math.min(...scores),
    };
  }, [filteredAttempts]);

  return (
    <LayoutShell title="Quiz results">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">
          Results for quiz {quizTitle ? `"${quizTitle}"` : ""}
        </h1>

        {/* Section Filter */}
        {teacherSections.length > 0 && (
          <div className="mb-4">
            <label className="text-sm font-medium mr-2">Filter by section:</label>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="border px-3 py-2 rounded"
            >
              <option value="all">All Sections</option>
              {teacherSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.code}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading attempts...</p>
        ) : stats.rows.length === 0 ? (
          <p className="text-sm text-slate-500">
            No finished attempts for this filter.
          </p>
        ) : (
          <>
            {/* Summary numbers */}
            <div className="grid sm:grid-cols-3 gap-4 mt-4 mb-6">
              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-xs text-slate-500">Average score</p>
                <p className="text-lg font-semibold text-orange-600">
                  {stats.average}%
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-xs text-slate-500">Highest score</p>
                <p className="text-lg font-semibold text-green-600">
                  {stats.highest}%
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50">
                <p className="text-xs text-slate-500">Lowest score</p>
                <p className="text-lg font-semibold text-red-600">
                  {stats.lowest}%
                </p>
              </div>
            </div>

            {/* Table of latest attempt per student */}
            <div className="overflow-x-auto bg-white shadow rounded-lg">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-600">
                      Student name
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-600">
                      Student ID
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-600">
                      Latest score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.rows.map((row) => (
                    <tr key={row.studentId} className="border-t">
                      <td className="px-4 py-2">
                        {row.studentName || "Unknown"}
                      </td>
                      <td className="px-4 py-2">
                        {row.universityId || "-"}
                      </td>
                      <td className="px-4 py-2">
                        {row.latestScore}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </LayoutShell>
  );
}
