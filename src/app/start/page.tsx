import { GuestSession } from "./guest-session";

export default function StartPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="notebook-sheet w-full max-w-lg rounded-lg p-8 md:p-12">
        <GuestSession />
      </div>
    </main>
  );
}
