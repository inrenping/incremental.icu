'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { IconEye, IconLogin } from '@tabler/icons-react';
import { setPreviewMode } from '@/lib/api';

/**
 * 预览页共享基建：
 * - usePreviewMode：页面挂载时开启 api.ts 的 preview 模式（请求改写到 demo 接口），卸载时关闭。
 * - PreviewBanner：顶部细横幅，告知访客这是预览数据。
 * - PreviewActionDialog：写操作按钮点击后弹出，提示登录后操作。
 */

export function usePreviewMode() {
  useEffect(() => {
    setPreviewMode(true);
    return () => {
      setPreviewMode(false);
    };
  }, []);
}

export function PreviewBanner() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-full border border-border/60 bg-muted/50 px-4 py-1.5 text-xs text-muted-foreground">
      <IconEye className="h-3.5 w-3.5" />
      <span>预览模式 · 展示测试账号数据 · 仅用于展示。实际使用请注册账号使用。</span>
    </div>
  );
}

export function PreviewActionDialog({
  open,
  onOpenChange,
  actionLabel,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  actionLabel?: string;
}) {
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>这是预览数据</DialogTitle>
          <DialogDescription>
            {actionLabel ? `「${actionLabel}」为写操作，当前为预览模式。` : '当前为预览模式，仅可查看数据。'}
            登录后即可操作。
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={() => router.push('/sign-in')}>
            <IconLogin className="h-4 w-4" />
            去登录
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
