import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

const GENERIC_API_ERROR = "An error occurred"; // api-client's fallback text

/**
 * The message to show for a failed request. api-client rejects with
 * `new Error(response.data.message)`, so this is normally the API's own
 * wording, e.g. "This email is already used by Akinwande Moshood (Dila Qaid,
 * MKA-OYO-078)".
 */
export function errorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return message && message !== GENERIC_API_ERROR ? message : fallback;
}

/**
 * Also pins an API error to the field it is about (e.g. a duplicate email), so
 * it stays visible next to the input after the snackbar has gone.
 */
export function setServerFieldError<T extends FieldValues>(
  form: UseFormReturn<T>,
  message: string,
  hints: [RegExp, Path<T>][],
) {
  const field = hints.find(([pattern]) => pattern.test(message))?.[1];
  if (field) form.setError(field, { type: "server", message });
}
