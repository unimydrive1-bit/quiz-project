import client from "./client";

export const fetchSuperAdminUsers = () =>
  client.get("super-admin/users/");

export const deleteSuperAdminUser = (userId) =>
  client.delete(`super-admin/users/${userId}/delete/`);
