export type ApiErrorShape = {
  error: { code: string; message: string; details?: unknown };
};

export type LoginResponse = { token: string };

export type UserProfile = {
  id: string;
  fullName?: string;
  email: string;
};
