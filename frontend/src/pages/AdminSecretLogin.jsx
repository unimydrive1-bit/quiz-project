import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AdminSecretLogin() {
  const navigate = useNavigate();

  // Hardcoded admin account
  const SECRET_USER = "A";
  const SECRET_PASS = "123";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === SECRET_USER && password === SECRET_PASS) {
      // Save custom admin session locally
      localStorage.setItem("adminSecret", "true");
      navigate("/super-admin-panel-987");
    } else {
      setError("Wrong username or password");
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-slate-100 px-4">
      <form
        onSubmit={handleLogin}
        className="bg-white shadow-lg rounded-xl p-8 w-full max-w-sm"
      >
        <h1 className="text-2xl font-bold text-center mb-6 text-indigo-700">
          Admin Access
        </h1>

        {error && (
          <p className="text-red-600 text-center mb-3">{error}</p>
        )}

        <label className="label">Username</label>
        <input
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <label className="label mt-2">Password</label>
        <input
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          className="btn-primary w-full mt-4"
        >
          Enter Admin Panel
        </button>
      </form>
    </div>
  );
}
