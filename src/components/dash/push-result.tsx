import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

/**
 * 推送/上传结果的内联展示框（嵌入既有 Dialog 内使用）。
 * 成功 emerald 体系、失败 red 体系，亮暗双套，跟随主题 token。
 */
export function PushResultBox({
  success,
  result,
  title,
}: {
  success: boolean;
  result: unknown;
  title?: string;
}) {
  return (
    <div
      className={`mt-4 whitespace-pre-wrap break-all rounded-md border p-3 text-sm font-mono ${
        success
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
      }`}
    >
      {title ? `${title}\n` : ""}
      {JSON.stringify(result, null, 2)}
    </div>
  );
}

/**
 * 推送结果的独立弹窗（自动关闭）。
 */
export function PushResultDialog({
  open,
  onClose,
  success,
  title,
  description,
}: {
  open: boolean;
  onClose: () => void;
  success: boolean;
  title: string;
  description?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle
            className={
              success
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-red-700 dark:text-red-300"
            }
          >
            {title}
          </DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
