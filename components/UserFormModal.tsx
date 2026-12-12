"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import Modal from "./Modal";
import { Button, Field, Input, Select } from "./ui";
import { ApiClientError, api } from "@/hooks/useApi";
import { passwordRule, userFormSchema, type UserFormInput } from "@/lib/validators";
import type { ClassDTO, UserDTO } from "@/types";

export default function UserFormModal({
  open,
  role,
  user,
  classes,
  onClose,
  onSaved,
}: {
  open: boolean;
  role: "student" | "teacher";
  user?: UserDTO | null;
  classes: ClassDTO[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!user;
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormInput>({ resolver: zodResolver(userFormSchema) });

  useEffect(() => {
    if (open) {
      reset({
        name: user?.name ?? "",
        email: user?.email ?? "",
        password: "",
        className: user?.className ?? "",
        isActive: user?.isActive ?? true,
      });
    }
  }, [open, user, reset]);

  async function onSubmit(v: UserFormInput) {
    // Password rules depend on create vs edit, so they are checked here.
    const pw = v.password?.trim() ?? "";
    if (!editing || pw) {
      const r = passwordRule.safeParse(pw);
      if (!r.success) return setError("password", { message: r.error.issues[0]?.message ?? "Invalid password" });
    }
    if (role === "student" && !v.className) return setError("className", { message: "Select a class" });

    try {
      if (editing) {
        await api(`/api/users/${user!._id}`, {
          method: "PUT",
          body: {
            name: v.name,
            email: v.email,
            isActive: v.isActive,
            ...(role === "student" ? { className: v.className } : {}),
            ...(pw ? { password: pw } : {}),
          },
        });
      } else {
        await api("/api/users", {
          method: "POST",
          body: {
            name: v.name,
            email: v.email,
            password: pw,
            role,
            isActive: v.isActive,
            ...(role === "student" ? { className: v.className } : {}),
          },
        });
      }
      toast.success(`${role === "student" ? "Student" : "Teacher"} ${editing ? "updated" : "added"} successfully`);
      onSaved();
      onClose();
    } catch (e) {
      if (e instanceof ApiClientError) {
        for (const [field, msgs] of Object.entries(e.fields ?? {})) {
          if (msgs?.[0]) setError(field as keyof UserFormInput, { message: msgs[0] });
        }
        toast.error(e.message);
      } else toast.error("Something went wrong. Please try again.");
    }
  }

  const label = role === "student" ? "student" : "teacher";
  return (
    <Modal open={open} onClose={onClose} title={editing ? `Edit ${label}` : `Add ${label}`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Full name" error={errors.name?.message}>
          <Input invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field
          label={editing ? "New password (optional)" : "Password"}
          error={errors.password?.message}
          hint={editing ? "Leave blank to keep the current password" : "At least 8 characters with a letter and a number"}
        >
          <Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} />
        </Field>
        {role === "student" && (
          <Field label="Class" error={errors.className?.message}>
            <Select invalid={!!errors.className} {...register("className")}>
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c._id} value={c.label}>
                  {c.label} ({c.academicYear})
                </option>
              ))}
            </Select>
          </Field>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--primary))]" {...register("isActive")} />
          Account is active
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {editing ? "Save changes" : `Add ${label}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
