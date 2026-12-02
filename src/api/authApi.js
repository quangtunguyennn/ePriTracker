import api from "./client";

const publicRequest = { skipAuth: true, skipAuthRedirect: true };

/** @returns {{ token: string, userRoles: string[] }} */
export const login = (email, password) =>
  api.post("/api/auth/login", { email, password }, publicRequest).then((res) => res.data);

export const register = ({ firstName, lastName, email, password }) =>
  api
    .post("/api/auth/register", { firstName, lastName, email, password }, publicRequest)
    .then((res) => res.data);

export const verifyEmail = (email, code) =>
  api.post("/api/auth/verify-email", { email, code }, publicRequest).then((res) => res.data);

export const resendVerification = (email) =>
  api.post("/api/auth/resend-verification", { email }, publicRequest).then((res) => res.data);

export const googleConfig = () => api.get("/api/auth/google-config", publicRequest).then((res) => res.data);
export const googleLogin = (credential) =>
  api.post("/api/auth/google", { credential }, publicRequest).then((res) => res.data);
export const verifyGoogle = (challengeId, code) =>
  api.post("/api/auth/google/verify", { challengeId, code }, publicRequest).then((res) => res.data);
export const resendGoogle = (challengeId) =>
  api.post("/api/auth/google/resend", { challengeId }, publicRequest).then((res) => res.data);

/** Thông tin user hiện tại. Tự xử lý 401 (token hết hạn) thay vì bị chuyển trang. */
export const getMe = (options = {}) =>
  api.get("/api/auth/me", { ...options, skipAuthRedirect: true }).then((res) => res.data);

export const updateProfile = (firstName, lastName) =>
  api.patch("/api/auth/me", { firstName, lastName }, { skipAuthRedirect: true, timeout: 20000 }).then((res) => res.data);

const passwordSetupRequest = { skipAuthRedirect: true, timeout: 20000 };

export const startPasswordSetup = () =>
  api.post("/api/auth/password/setup", null, passwordSetupRequest).then((res) => res.data);
export const resendPasswordSetup = (challengeId) =>
  api.post("/api/auth/password/setup/resend", { challengeId }, passwordSetupRequest).then((res) => res.data);
export const verifyPasswordSetup = (challengeId, code, password) =>
  api.post("/api/auth/password/setup/verify", { challengeId, code, password }, passwordSetupRequest).then((res) => res.data);

export const startPasswordChange = (currentPassword) =>
  api.post("/api/auth/password/change", { currentPassword }, passwordSetupRequest).then((res) => res.data);
export const resendPasswordChange = (challengeId) =>
  api.post("/api/auth/password/change/resend", { challengeId }, passwordSetupRequest).then((res) => res.data);
export const verifyPasswordChange = (challengeId, code, newPassword) =>
  api.post("/api/auth/password/change/verify", { challengeId, code, newPassword }, passwordSetupRequest).then((res) => res.data);
