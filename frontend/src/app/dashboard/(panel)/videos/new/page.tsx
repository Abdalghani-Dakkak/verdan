import { Suspense } from "react";
import { NewVideo } from "./NewVideo";

export default function NewVideoPage() {
  return (
    <Suspense>
      <NewVideo />
    </Suspense>
  );
}
