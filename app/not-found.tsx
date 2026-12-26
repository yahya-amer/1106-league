import { Fault } from "@/components/ui";

export default function Missing() {
  return <Fault title="Nothing here" text="That page doesn't exist."><a className="btn primary" href="/">Go to the matches</a></Fault>;
}
