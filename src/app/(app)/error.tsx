"use client";

import { Button } from "@/components/ui/button";

export default function AppError() {
  return (
    <>
      <h1 className="text-4xl">This page didn&apos;t load</h1>
      <p className="mt-3 mb-5">Your diary is still saved. Check your connection, then try again.</p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </>
  );
}
