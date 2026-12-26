"use client";
import { Button, Fault } from "@/components/ui";

export default function Broken() {
  return <Fault title="Something went wrong" text="Your predictions are safe. Reload to carry on."><Button onClick={() => location.reload()}>Reload</Button></Fault>;
}
