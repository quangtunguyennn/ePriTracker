import api from "./client";

export const blogApi = {
  list: (page) => api.get("/api/blog", { params: { page } }).then((r) => r.data),
  get: (slug) => api.get(`/api/blog/${encodeURIComponent(slug)}`).then((r) => r.data),
  adminList: (page, status) => api.get("/api/admin/blog", { params: { page, status: status || undefined } }).then((r) => r.data),
  adminGet: (id) => api.get(`/api/admin/blog/${id}`).then((r) => r.data),
  categories: () => api.get("/api/admin/blog/categories").then((r) => r.data),
  createCategory: (name) => api.post("/api/admin/blog/categories", { name }).then((r) => r.data),
  validate: (body) => api.post("/api/admin/blog/validate", body),
  create: (body) => api.post("/api/admin/blog/import", body).then((r) => r.data),
  update: (id, body) => api.put(`/api/admin/blog/${id}`, body).then((r) => r.data),
  publish: (id) => api.post(`/api/admin/blog/${id}/publish`).then((r) => r.data),
  unpublish: (id) => api.post(`/api/admin/blog/${id}/unpublish`).then((r) => r.data),
};
