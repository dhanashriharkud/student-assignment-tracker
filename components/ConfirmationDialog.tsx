"use client";

import { AlertTriangle } from "lucide-react";
import Modal from "./Modal";
import { Button } from "./ui";

export default function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} className="sm:max-w-md">
      <div className="flex gap-3">
        <div className="h-fit rounded-xl bg-danger/10 p-2 text-danger">
          <AlertTriangle className="h-5 w-5" aria-hidden />
        </div>
        <p className="text-sm text-muted">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
