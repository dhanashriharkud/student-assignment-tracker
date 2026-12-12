"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input } from "./ui";
import { ApiClientError, api } from "@/hooks/useApi";
import { loginSchema, type LoginInput } from "@/lib/validators";
import type { UserDTO } from "@/types";

export default function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setFormError("");
    try {
      const { data } = await api<{ user: UserDTO }>("/api/auth/login", { method: "POST", body: values });
      const home = `/${data.user.role}`;
      // Only follow ?next= when it stays inside the user's own role area.
      const target = next && (next === home || next.startsWith(`${home}/`)) ? next : home;
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      router.replace(target);
      router.refresh();
    } catch (e) {
      const msg = e instanceof ApiClientError ? e.message : "Could not sign in. Please try again.";
      setFormError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formError && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
          {formError}
        </p>
      )}
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" placeholder="you@school.edu" invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <div className="relative">
          <Input
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your password"
            invalid={!!errors.password}
            className="pr-10"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-fg"
          >
            {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </Field>
      <Button type="submit" loading={isSubmitting} className="w-full">
        Sign in
      </Button>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
