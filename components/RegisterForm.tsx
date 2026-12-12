"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, GraduationCap, Presentation } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Select } from "./ui";
import { ApiClientError, api, useFetch } from "@/hooks/useApi";
import { cn } from "@/lib/utils";
import { registerFormSchema, type RegisterFormInput } from "@/lib/validators";
import type { ClassDTO, UserDTO } from "@/types";

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function RegisterForm() {
  const router = useRouter();
  const { data: classes, error: classesError } = useFetch<ClassDTO[]>("/api/classes");
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { role: "student" },
  });
  const role = watch("role");
  const score = strength(watch("password") ?? "");

  async function onSubmit({ confirmPassword: _c, ...values }: RegisterFormInput) {
    try {
      const { data } = await api<{ user?: UserDTO; pendingApproval: boolean }>("/api/auth/register", {
        method: "POST",
        body: values,
      });
      if (data.pendingApproval) {
        setPending(true);
        return;
      }
      toast.success("Account created. Welcome aboard!");
      router.replace(`/${values.role}`);
      router.refresh();
    } catch (e) {
      if (e instanceof ApiClientError) {
        // Show server-side field errors under the matching inputs.
        for (const [field, msgs] of Object.entries(e.fields ?? {})) {
          if (msgs?.[0]) setError(field as keyof RegisterFormInput, { message: msgs[0] });
        }
        toast.error(e.message);
      } else toast.error("Could not create the account. Please try again.");
    }
  }

  if (pending) {
    return (
      <div className="py-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden />
        <h2 className="mt-3 text-lg font-bold">Account created</h2>
        <p className="mt-1 text-sm text-muted">An administrator needs to activate your account before you can sign in.</p>
        <Link href="/login" className="mt-5 inline-block text-sm font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {classesError && (
        <p role="alert" className="rounded-xl bg-warning/10 px-3 py-2 text-sm font-medium text-warning">
          {classesError}
        </p>
      )}
      <Field label="Full name" error={errors.name?.message}>
        <Input autoComplete="name" placeholder="Your full name" invalid={!!errors.name} {...register("name")} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" placeholder="you@school.edu" invalid={!!errors.email} {...register("email")} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">I am a</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "student", label: "Student", Icon: GraduationCap },
              { value: "teacher", label: "Teacher", Icon: Presentation },
            ] as const
          ).map(({ value, label, Icon }) => (
            <label key={value} className="cursor-pointer">
              <input type="radio" value={value} className="peer sr-only" {...register("role")} />
              <span className="flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-sm font-medium text-muted transition-all hover:border-primary/50 peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/60">
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </span>
            </label>
          ))}
        </div>
        {errors.role?.message && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
            {errors.role.message}
          </p>
        )}
      </fieldset>
      {role === "student" && (
        <Field
          label="Class"
          error={errors.className?.message}
          hint={classes && classes.length === 0 ? "No classes exist yet. Ask an administrator to create one." : undefined}
        >
          <Select invalid={!!errors.className} {...register("className")}>
            <option value="">Select class</option>
            {classes?.map((c) => (
              <option key={c._id} value={c.label}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Password" error={errors.password?.message} hint="At least 8 characters with a letter and a number">
        <Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} />
      </Field>
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-1.5 flex-1 rounded-full bg-line transition-colors", i < score && (score <= 1 ? "bg-danger" : score <= 2 ? "bg-warning" : "bg-success"))}
          />
        ))}
      </div>
      <Field label="Confirm password" error={errors.confirmPassword?.message}>
        <Input type="password" autoComplete="new-password" invalid={!!errors.confirmPassword} {...register("confirmPassword")} />
      </Field>
      <Button type="submit" loading={isSubmitting} className="w-full">
        Create account
      </Button>
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
