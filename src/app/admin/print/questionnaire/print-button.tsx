"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} size="lg">
      <Printer /> In phiếu
    </Button>
  );
}
