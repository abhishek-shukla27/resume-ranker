export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function mapAuthError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "account_exists") {
      return "An account with this email already exists. Sign in with the method you used first.";
    }
    if (err.code === "account_disabled") {
      return "This account has been disabled. Contact support for help.";
    }
    if (err.code === "rate_limited") {
      return "Too many attempts. Wait a minute and try again.";
    }
    return err.message;
  }

  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code ?? "")
      : "";

  switch (code) {
    case "auth/account-exists-with-different-credential":
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in with the method you used first.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "The email or password you entered is incorrect.";
    case "auth/weak-password":
      return "Password must be at least 10 characters long.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled before finishing. Try again when ready.";
    case "auth/popup-blocked":
      return "The sign-in window was blocked by your browser. Allow pop-ups or try again.";
    case "auth/invalid-phone-number":
      return "Enter a valid phone number including your country code.";
    case "auth/invalid-verification-code":
      return "That verification code is incorrect. Check the code and try again.";
    case "auth/code-expired":
      return "That verification code has expired. Request a new code.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes before trying again.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support for help.";
    default:
      return "Could not complete sign-in. Please try again.";
  }
}
