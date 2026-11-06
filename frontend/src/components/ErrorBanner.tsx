import { Alert } from "./Alert";

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <Alert title="Something went wrong" tone="danger">
      {message}
    </Alert>
  );
}
