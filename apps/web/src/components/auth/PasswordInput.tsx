"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconButton, Input, type InputProps } from "@/components/UI";

export type PasswordInputProps = Omit<InputProps, "type" | "rightElement">;

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      rightElement={
        <IconButton
          label={visible ? "Hide password" : "Show password"}
          size="sm"
          onClick={() => setVisible((prev) => !prev)}
          disabled={props.disabled}
          className="-mr-1.5 h-7 w-7"
          icon={
            visible ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        />
      }
    />
  );
}
