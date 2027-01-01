export class ProjectAccessError extends Error {
  constructor(readonly status: 401 | 403) {
    super(
      status === 401
        ? "Sign in and reopen the link."
        : "Access unavailable. Check your account and invitation.",
    );
  }
}
