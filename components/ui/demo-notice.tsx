import React from "react";
import { Alert } from "@/components/ui/alert";

interface DemoNoticeProps {
  title?: string;
  message?: string;
  className?: string;
}

export function DemoNotice({
  title = "Interactive Platform Preview",
  message = "This interface showcases the SteelCore Industrial ERP architecture. Form submissions and specifications operate with configurable defaults for any steel distribution business.",
  className,
}: DemoNoticeProps) {
  return (
    <Alert variant="warning" title={title} className={className}>
      {message}
    </Alert>
  );
}

