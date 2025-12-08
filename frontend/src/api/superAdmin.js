// frontend/src/api/superAdmin.js
import client from "./client";

// === USERS ===
export const fetchSuperAdminUsers = () =>
  client.get("super-admin/users/");

export const deleteSuperAdminUser = (id) =>
  client.delete(`super-admin/users/${id}/delete/`);

// === SECTIONS ===
export const fetchSections = () =>
  client.get("super-admin/sections/");

export const createSection = (code) =>
  client.post("super-admin/sections/", { code });

export const deleteSection = (id) =>
  client.delete(`super-admin/sections/${id}/delete/`);

// === ASSIGN SECTIONS TO USER ===
export const assignSections = (payload) =>
  client.post("super-admin/assign-sections/", payload);
// payload = { user_id: number, section_ids: [id1, id2, ...] }
